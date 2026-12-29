import copy
import hashlib
import json
import socket
import subprocess

import pytest

from network_simulation.decision_comparison import (
    INPUTS,
    SIDES,
    TOOLS,
    UPSTREAM_REVISION,
    compare_decisions,
    main,
)


def save(path, value):
    path.write_text(json.dumps(value), encoding="utf-8")


def reference(path):
    return {"path": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def unit(identifier, status="boolean", decision=True):
    row = {"unit_id": identifier, "status": status, "requirement_findings": {}}
    row["decision" if status == "boolean" else "reason"] = (
        decision if status == "boolean" else f"Synthetic {status} reason"
    )
    return row


@pytest.fixture
def evidence(tmp_path):
    inputs = {}
    tools = {}
    for role in (*INPUTS, *TOOLS):
        path = tmp_path / f"{role}.txt"
        path.write_text(f"Synthetic {role} bytes, not study evidence.", encoding="utf-8")
        if role in INPUTS:
            inputs[role] = reference(path)
        else:
            tools[role] = dict(reference(path), version="synthetic-1")
    binding = {
        "evidence_kind": "synthetic_control", "upstream_revision": UPSTREAM_REVISION,
        "rego_version": "v1", "query": "data.synthetic.allow", "inputs": inputs, "tools": tools,
    }
    task = {
        "task_id": "synthetic-task", "unit_ids": ["synthetic-task:allow"],
        "binding": binding, "records": {},
    }
    records = {
        side: {
            "schema_version": 1, "record_kind": "decision_stage_record",
            "task_id": task["task_id"], "side": side, "binding": copy.deepcopy(binding),
            "units": [unit(task["unit_ids"][0])],
        } for side in SIDES
    }
    manifest = {
        "schema_version": 1, "record_kind": "offline_decision_comparison", "tasks": [task],
    }
    return {"root": tmp_path, "path": tmp_path / "manifest.json", "manifest": manifest,
            "task": task, "records": records}


def write_evidence(evidence, *, sync_binding=False):
    for side, record in evidence["records"].items():
        if sync_binding:
            record["binding"] = copy.deepcopy(evidence["task"]["binding"])
        path = evidence["root"] / f"{side}.json"
        save(path, record)
        evidence["task"]["records"][side] = reference(path)
    save(evidence["path"], evidence["manifest"])


def compare(evidence):
    return compare_decisions(evidence["root"], evidence["path"])


def test_boolean_agreements_disagreement_and_findings_are_independent(evidence, monkeypatch, capsys):
    identifiers = ["true", "false", "different"]
    evidence["task"]["unit_ids"] = identifiers
    for side, decisions in (("upstream", [True, False, True]), ("local", [True, False, False])):
        evidence["records"][side]["units"] = [
            unit(identifier, decision=decision) for identifier, decision in zip(identifiers, decisions)
        ]
    evidence["records"]["local"]["units"][0]["requirement_findings"] = {
        "R1": "A supplied violation does not replace the Boolean decision.",
    }
    write_evidence(evidence)
    before = {path: path.read_bytes() for path in evidence["root"].iterdir()}

    def forbidden(*args, **kwargs):
        pytest.fail("The offline comparison must not start processes or access the network.")

    monkeypatch.setattr(subprocess, "Popen", forbidden)
    monkeypatch.setattr(socket, "socket", forbidden)
    assert main(["--root", str(evidence["root"]), "--manifest", str(evidence["path"])]) == 0
    captured = capsys.readouterr()
    assert captured.err == ""
    result = json.loads(captured.out)
    group = result["groups"]["synthetic_control"]
    assert group["jointly_successful_boolean"] == 3
    assert group["agreement"] == pytest.approx(2 / 3)
    assert {key: value for key, value in group["counts"].items() if value} == {
        "true_agreement": 1, "false_agreement": 1, "disagreement": 1,
    }
    assert result["units"][0]["local"]["decision"] is True
    assert result["units"][0]["local"]["requirement_findings"] == {
        "R1": "A supplied violation does not replace the Boolean decision.",
    }
    assert result["manifest_sha256"] == reference(evidence["path"])["sha256"]
    assert result["groups"]["study"]["agreement"] is None
    assert "not semantic approval" in result["scope"]
    assert {path: path.read_bytes() for path in evidence["root"].iterdir()} == before


def test_no_joint_booleans_preserves_overlapping_errors_exclusions_and_reasons(evidence):
    pairs = [("error", "excluded"), ("undefined", "error"), ("boolean", "undefined")]
    identifiers = [f"u{i}" for i in range(len(pairs))]
    evidence["task"]["unit_ids"] = identifiers
    for index, side in enumerate(SIDES):
        evidence["records"][side]["units"] = [
            unit(identifier, pair[index]) for identifier, pair in zip(identifiers, pairs)
        ]
    write_evidence(evidence)
    result = compare(evidence)
    group = result["groups"]["synthetic_control"]
    assert group["units"] == 3
    assert group["jointly_successful_boolean"] == 0
    assert group["agreement"] is None
    assert group["counts"] == {
        "true_agreement": 0, "false_agreement": 0, "disagreement": 0,
        "undefined": 2, "execution_error": 2, "excluded": 1,
    }
    assert group["side_status_counts"] == {
        "upstream": {"boolean": 1, "undefined": 1, "error": 1, "excluded": 0},
        "local": {"boolean": 0, "undefined": 1, "error": 1, "excluded": 1},
    }
    assert result["units"][0]["outcomes"] == ["execution_error", "excluded"]
    assert result["units"][0]["upstream"]["reason"] == "Synthetic error reason"
    assert result["units"][0]["local"]["reason"] == "Synthetic excluded reason"


def test_nonboolean_pairs_do_not_dilute_boolean_denominator(evidence):
    evidence["task"]["unit_ids"] = ["agrees", "error", "excluded", "undefined"]
    for side in SIDES:
        evidence["records"][side]["units"] = [
            unit("agrees", decision=False), unit("error", "error"),
            unit("excluded", "excluded"), unit("undefined", "undefined"),
        ]
    write_evidence(evidence)
    group = compare(evidence)["groups"]["synthetic_control"]
    assert group["units"] == 4
    assert group["jointly_successful_boolean"] == 1
    assert group["agreement"] == 1
    assert group["counts"]["false_agreement"] == 1
    assert group["counts"]["execution_error"] == 1
    assert group["side_status_counts"]["local"]["error"] == 1


def test_synthetic_and_study_are_never_pooled(evidence):
    write_evidence(evidence)
    study = copy.deepcopy(evidence["task"])
    study.update(task_id="labelled-study", unit_ids=["labelled-study:u"])
    study["binding"]["evidence_kind"] = "study"
    for side in SIDES:
        record = copy.deepcopy(evidence["records"][side])
        record.update(task_id=study["task_id"], binding=study["binding"],
                      units=[unit(study["unit_ids"][0], decision=(side == "upstream"))])
        path = evidence["root"] / f"study-{side}.json"
        save(path, record)
        study["records"][side] = reference(path)
    evidence["manifest"]["tasks"].append(study)
    save(evidence["path"], evidence["manifest"])
    result = compare(evidence)
    assert result["groups"]["synthetic_control"]["agreement"] == 1
    assert result["groups"]["study"]["agreement"] == 0
    assert "agreement" not in result
    assert [row["evidence_kind"] for row in result["units"]] == ["synthetic_control", "study"]


@pytest.mark.parametrize("role", [*INPUTS, *TOOLS, "upstream", "local"])
@pytest.mark.parametrize("change", ["changed", "missing"])
def test_every_pinned_file_is_required_and_verified(evidence, role, change):
    write_evidence(evidence)
    path = evidence["root"] / (f"{role}.json" if role in SIDES else f"{role}.txt")
    if change == "changed":
        path.write_text("changed bytes", encoding="utf-8")
    else:
        path.unlink()
    with pytest.raises(ValueError, match="SHA-256 mismatch|inside the repository"):
        compare(evidence)


@pytest.mark.parametrize("digest", ["0" * 63, "A" * 64, "g" * 64, 0, None, "pending"])
def test_strict_digest_syntax(evidence, digest):
    evidence["task"]["binding"]["inputs"]["plan"]["sha256"] = digest
    write_evidence(evidence, sync_binding=True)
    with pytest.raises(ValueError, match="SHA-256"):
        compare(evidence)


@pytest.mark.parametrize("path", [
    "../outside.txt", "..\\outside.txt", "folder\\..\\plan.txt", "/outside.txt",
    "\\outside.txt", "C:\\outside.txt", "C:outside.txt", "\\\\server\\share\\file",
    "plan.txt:stream",
])
def test_uncontained_or_nonportable_paths_are_rejected(evidence, path):
    evidence["task"]["binding"]["inputs"]["plan"]["path"] = path
    write_evidence(evidence, sync_binding=True)
    with pytest.raises(ValueError, match="relative|inside the repository"):
        compare(evidence)


def test_symlink_escape_is_rejected_even_with_matching_hash(evidence):
    root = evidence["root"] / "contained"
    root.mkdir()
    outside = evidence["root"] / "outside.txt"
    outside.write_text("synthetic outside bytes", encoding="utf-8")
    link = root / "link.txt"
    try:
        link.symlink_to(outside)
    except OSError:
        pytest.skip("Symlink creation requires Windows privileges.")
    write_evidence(evidence)
    manifest = copy.deepcopy(evidence["manifest"])
    manifest["tasks"][0]["binding"]["inputs"]["plan"] = {
        "path": "link.txt", "sha256": reference(outside)["sha256"],
    }
    path = root / "manifest.json"
    save(path, manifest)
    # Other roles point at contained files so validation reaches the escaping plan.
    for role in ("source", "requirements", "spec", "config"):
        (root / f"{role}.txt").write_bytes((evidence["root"] / f"{role}.txt").read_bytes())
    with pytest.raises(ValueError, match="inside the repository"):
        compare_decisions(root, path)


def test_windows_relative_paths_work_on_both_platforms(evidence):
    folder = evidence["root"] / "nested"
    folder.mkdir()
    source = evidence["root"] / "plan.txt"
    source.rename(folder / source.name)
    evidence["task"]["binding"]["inputs"]["plan"]["path"] = "nested\\plan.txt"
    write_evidence(evidence, sync_binding=True)
    assert compare(evidence)["validation"] == "passed"


def test_explicit_rego_v0_is_supported(evidence):
    evidence["task"]["binding"]["rego_version"] = "v0"
    write_evidence(evidence, sync_binding=True)
    assert compare(evidence)["validation"] == "passed"


@pytest.mark.parametrize("field", [
    "plan", "policy", "source", "requirements", "spec", "config",
    "rego_version", "query", "upstream_revision", "evidence_kind",
    "opa", "upstream_adapter", "local_adapter",
])
def test_side_binding_mismatch_is_not_an_exclusion(evidence, field):
    binding = evidence["records"]["local"]["binding"]
    if field in INPUTS:
        binding["inputs"][field]["sha256"] = "0" * 64
    elif field in TOOLS:
        binding["tools"][field]["version"] = "other-version"
    else:
        binding[field] = "different"
    write_evidence(evidence)
    with pytest.raises(ValueError, match="provenance binding mismatch"):
        compare(evidence)


@pytest.mark.parametrize("field,value", [
    ("upstream_revision", "0" * 40), ("rego_version", "pending"), ("rego_version", 1),
    ("query", "data"), ("query", "data.foo; true"), ("query", "data.foo[0]"),
    ("query", "data.foo()"), ("query", "data.foo.true"), ("query", "data._.allow"),
    ("query", ""), ("evidence_kind", "synthetic"), ("evidence_kind", None),
])
def test_invalid_manifest_binding_even_when_sides_match(evidence, field, value):
    evidence["task"]["binding"][field] = value
    write_evidence(evidence, sync_binding=True)
    with pytest.raises(ValueError):
        compare(evidence)


@pytest.mark.parametrize("decision", [0, 1, "true", None, [], {}])
def test_boolean_is_not_integer_or_other_json_value(evidence, decision):
    evidence["records"]["local"]["units"][0]["decision"] = decision
    write_evidence(evidence)
    with pytest.raises(ValueError, match="strict Boolean"):
        compare(evidence)


@pytest.mark.parametrize("status", ["pending", "success", "failed", "", None, 1, [], {}])
def test_unknown_statuses_are_validation_errors(evidence, status):
    evidence["records"]["local"]["units"][0]["status"] = status
    write_evidence(evidence)
    with pytest.raises(ValueError, match="unit status"):
        compare(evidence)


@pytest.mark.parametrize("change", [
    "manifest_task", "manifest_unit", "cross_task_unit", "record_unit", "missing_unit",
    "extra_unit", "wrong_task", "wrong_side",
])
def test_identities_must_be_unique_and_exact(evidence, change):
    task = evidence["task"]
    local = evidence["records"]["local"]
    if change == "manifest_task":
        evidence["manifest"]["tasks"].append(copy.deepcopy(task))
    elif change == "manifest_unit":
        task["unit_ids"] *= 2
    elif change == "cross_task_unit":
        evidence["manifest"]["tasks"].append(dict(copy.deepcopy(task), task_id="other"))
    elif change == "record_unit":
        local["units"] *= 2
    elif change == "missing_unit":
        local["units"] = []
    elif change == "extra_unit":
        local["units"].append(unit("unknown"))
    elif change == "wrong_task":
        local["task_id"] = "different"
    else:
        local["side"] = "upstream"
    write_evidence(evidence)
    with pytest.raises(ValueError, match="Duplicate|identities|mismatch"):
        compare(evidence)


@pytest.mark.parametrize("change", [
    "manifest_extra", "manifest_missing", "manifest_version_bool", "manifest_kind", "tasks_empty",
    "task_extra", "units_empty", "binding_extra", "inputs_missing", "tool_missing_version",
    "tool_extra", "tool_empty_version", "file_extra", "records_missing_side",
    "record_extra", "record_missing", "record_version_bool", "record_kind",
    "units_not_list", "unit_not_object", "unit_extra", "unit_missing_decision",
    "nonboolean_has_decision", "missing_reason", "empty_reason", "findings_not_object",
    "findings_empty_id", "findings_nontext", "findings_empty_text",
])
def test_strict_shapes_and_required_evidence(evidence, change):
    manifest, task, local = evidence["manifest"], evidence["task"], evidence["records"]["local"]
    binding = task["binding"]
    row = local["units"][0]
    if change == "manifest_extra":
        manifest["extra"] = True
    elif change == "manifest_missing":
        del manifest["record_kind"]
    elif change == "manifest_version_bool":
        manifest["schema_version"] = True
    elif change == "manifest_kind":
        manifest["record_kind"] = "other"
    elif change == "tasks_empty":
        manifest["tasks"] = []
    elif change == "task_extra":
        task["extra"] = True
    elif change == "units_empty":
        task["unit_ids"] = []
    elif change == "binding_extra":
        binding["extra"] = True
    elif change == "inputs_missing":
        del binding["inputs"]["spec"]
    elif change == "tool_missing_version":
        del binding["tools"]["opa"]["version"]
    elif change == "tool_extra":
        binding["tools"]["opa"]["extra"] = True
    elif change == "tool_empty_version":
        binding["tools"]["opa"]["version"] = " "
    elif change == "file_extra":
        binding["inputs"]["plan"]["extra"] = True
    elif change == "records_missing_side":
        pass
    elif change == "record_extra":
        local["extra"] = True
    elif change == "record_missing":
        del local["binding"]
    elif change == "record_version_bool":
        local["schema_version"] = True
    elif change == "record_kind":
        local["record_kind"] = "other"
    elif change == "units_not_list":
        local["units"] = {}
    elif change == "unit_not_object":
        local["units"] = [True]
    elif change == "unit_extra":
        row["extra"] = True
    elif change == "unit_missing_decision":
        del row["decision"]
    elif change == "nonboolean_has_decision":
        row.update(status="undefined", reason="Synthetic undefined")
    elif change in ("missing_reason", "empty_reason"):
        local["units"] = [unit(row["unit_id"], "error")]
        if change == "missing_reason":
            del local["units"][0]["reason"]
        else:
            local["units"][0]["reason"] = " "
    elif change == "findings_not_object":
        row["requirement_findings"] = []
    elif change == "findings_empty_id":
        row["requirement_findings"] = {" ": "violation"}
    elif change == "findings_nontext":
        row["requirement_findings"] = {"R1": False}
    else:
        row["requirement_findings"] = {"R1": ""}
    write_evidence(evidence)
    if change == "records_missing_side":
        del task["records"]["local"]
        save(evidence["path"], manifest)
    with pytest.raises((ValueError, TypeError)):
        compare(evidence)


@pytest.mark.parametrize("document", [
    '{"schema_version": 1, "schema_version": 1}',
    '{"schema_version": NaN}', '{"schema_version": Infinity}', '[1, 2]', '{broken', '\ufffd',
])
def test_invalid_json_and_duplicate_keys_are_rejected(evidence, document):
    evidence["path"].write_text(document, encoding="utf-8")
    with pytest.raises(ValueError):
        compare(evidence)


@pytest.mark.parametrize("failure", ["missing_manifest", "missing_input", "malformed", "bad_encoding"])
def test_cli_validation_errors_only_use_stderr_and_exit_two(evidence, capsys, failure):
    write_evidence(evidence)
    if failure == "missing_manifest":
        evidence["path"].unlink()
    elif failure == "missing_input":
        (evidence["root"] / "plan.txt").unlink()
    elif failure == "malformed":
        evidence["path"].write_text("{broken", encoding="utf-8")
    else:
        evidence["path"].write_bytes(b"\xff")
    with pytest.raises(SystemExit) as exc:
        main(["--root", str(evidence["root"]), "--manifest", str(evidence["path"])])
    assert exc.value.code == 2
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "Decision comparison validation failed:" in captured.err


def test_cli_help_needs_no_evidence(capsys):
    with pytest.raises(SystemExit) as exc:
        main(["--help"])
    assert exc.value.code == 0
    assert "--manifest" in capsys.readouterr().out


def test_manifest_must_be_inside_explicit_root(evidence):
    write_evidence(evidence)
    nested = evidence["root"] / "nested"
    nested.mkdir()
    with pytest.raises(ValueError, match="inside the repository"):
        compare_decisions(nested, evidence["path"])
