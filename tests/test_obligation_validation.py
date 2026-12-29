"""Synthetic controls only; no frozen runs or policy snapshots are opened."""

import copy
import hashlib
import json
import os
import subprocess
import sys
from collections import Counter, defaultdict

import pytest

from network_simulation.obligation_validation import (
    diff_registers,
    main,
    validate_register,
)

HASH = "a" * 64
OTHER = "b" * 64


def summarize(register):
    targets, fields, gaps = defaultdict(Counter), defaultdict(Counter), Counter()
    for binding in register["bindings"]:
        targets[binding["target"]]["bindings"] += 1
        for row in binding["obligations"]:
            for counts in (targets[binding["target"]], fields[row["field"]]):
                counts["entries"] += 1
                counts["checks"] += len(row["check_ids"])
                counts["linked" if row["check_ids"] else "unlinked"] += 1
            if not row["check_ids"]:
                gaps[row["primary_evidence"]] += 1
    register.update(totals=sum(targets.values(), Counter()), by_target=dict(targets),
                    by_field=dict(fields), unlinked_by_primary_evidence=gaps)
    return register


@pytest.fixture
def sample():
    register = summarize({
        "schema_version": 1,
        "scope": "Exact partial check links; not satisfaction.",
        "classification_revision": HASH,
        "bindings": [{
            "scenario_id": "SYNTHETIC-1", "target": "synthetic-target", "review_status": "draft",
            "manifest_sha256": HASH, "policy_sha256": HASH,
            "obligations": [
                {"id": "objective", "field": "objective", "requirement": "Keep  exact\nquotes.",
                 "check_ids": [], "primary_evidence": "overlapping_objective"},
                {"id": "component-1", "field": "required_components", "requirement": "router: one",
                 "check_ids": ["check-1"], "primary_evidence": "static"},
                {"id": "acceptance_criteria-1", "field": "acceptance_criteria",
                 "requirement": "Keep isolated.", "check_ids": [], "primary_evidence": "behavioral"},
            ],
        }],
    })
    catalog = {
        "schema_version": 1,
        "bindings": [{
            "scenario_id": "SYNTHETIC-1", "target": "synthetic-target",
            "manifest_sha256": HASH, "policy_sha256": HASH,
            "checks": [{"id": "check-1", "requirement_quote": "router: one"}],
        }],
    }
    return register, catalog


def test_exporter_shape_generic_denominator_and_no_mutation(sample):
    register, catalog = sample
    before = copy.deepcopy(sample)
    result = validate_register(register, catalog)
    assert result["entries"] == 3
    assert sample == before
    assert diff_registers(register, copy.deepcopy(register))["preserved"]
    register["bindings"][0]["obligations"][1]["index"] = 1
    validate_register(register, catalog)


@pytest.mark.parametrize("section", ["totals", "by_target", "by_field", "unlinked_by_primary_evidence"])
def test_inconsistent_summaries(sample, section):
    register, catalog = sample
    counts = register[section]
    if section == "by_target":
        counts = counts["synthetic-target"]
    elif section == "by_field":
        counts = counts["objective"]
    key = next(iter(counts))
    counts[key] += 1
    with pytest.raises(ValueError, match="inconsistent"):
        validate_register(register, catalog)


@pytest.mark.parametrize("kind", [
    "binding", "obligation", "link", "cross_row_link", "catalog_binding", "catalog_check",
])
def test_duplicate_identities_and_links(sample, kind):
    register, catalog = sample
    binding = register["bindings"][0]
    rows = binding["obligations"]
    if kind == "binding":
        register["bindings"].append(copy.deepcopy(binding))
    elif kind == "obligation":
        rows.append(copy.deepcopy(rows[1]))
    elif kind == "link":
        rows[1]["check_ids"].append("check-1")
    elif kind == "cross_row_link":
        rows[0]["check_ids"] = ["check-1"]
    elif kind == "catalog_binding":
        catalog["bindings"].append(copy.deepcopy(catalog["bindings"][0]))
    else:
        catalog["bindings"][0]["checks"] *= 2
    summarize(register)
    with pytest.raises(ValueError, match="duplicate"):
        validate_register(register, catalog)


@pytest.mark.parametrize("kind", ["missing", "quote", "policy", "manifest", "extra", "binding"])
def test_catalog_is_required_exact_and_binding_digest_matched(sample, kind):
    register, catalog = sample
    row = catalog["bindings"][0]
    if kind == "missing":
        row["checks"] = []
    elif kind == "quote":
        row["checks"][0]["requirement_quote"] += " "
    elif kind in ("policy", "manifest"):
        row[f"{kind}_sha256"] = OTHER
    elif kind == "extra":
        row["checks"].append({"id": "extra", "requirement_quote": "extra"})
    else:
        row["target"] = "other"
    with pytest.raises(ValueError):
        validate_register(register, catalog)


@pytest.mark.parametrize(("path", "value"), [
    (("schema_version",), True),
    (("schema_version",), 1.0),
    (("classification_revision",), "x" * 64),
    (("classification_revision",), "A" * 64),
    (("totals", "entries"), True),
    (("totals", "entries"), 3.0),
    (("bindings", 0, "manifest_sha256"), 123),
    (("bindings", 0, "policy_sha256"), "short"),
    (("bindings", 0, "review_status"), False),
    (("bindings", 0, "obligations"), {}),
    (("bindings", 0, "obligations", 0, "requirement"), ""),
    (("bindings", 0, "obligations", 0, "primary_evidence"), "reviewed"),
    (("bindings", 0, "obligations", 0, "check_ids"), "check-1"),
    (("bindings", 0, "obligations", 0, "field"), "invented"),
    (("bindings", 0, "obligations", 1, "id"), "component-0"),
    (("bindings", 0, "obligations", 1, "index"), True),
    (("bindings", 0, "obligations", 1, "index"), 2),
    (("bindings", 0, "obligations", 0, "extra"), "unknown"),
])
def test_strict_shapes_and_bool_integer_pitfalls(sample, path, value):
    register, catalog = sample
    parent = register
    for key in path[:-1]:
        parent = parent[key]
    parent[path[-1]] = value
    with pytest.raises(ValueError):
        validate_register(register, catalog)


def test_catalog_version_and_shapes_are_strict(sample):
    register, catalog = sample
    catalog["schema_version"] = True
    with pytest.raises(ValueError, match="integer"):
        validate_register(register, catalog)
    catalog["schema_version"] = 1
    catalog["bindings"][0]["checks"][0]["id"] = []
    with pytest.raises(ValueError, match="string"):
        validate_register(register, catalog)


def test_missing_catalog_binding_and_malformed_catalog_digest(sample):
    register, catalog = sample
    register["bindings"].append(copy.deepcopy(register["bindings"][0]))
    register["bindings"][1]["scenario_id"] = "SYNTHETIC-2"
    summarize(register)
    with pytest.raises(ValueError, match="exactly"):
        validate_register(register, catalog)
    catalog["bindings"][0]["manifest_sha256"] = True
    with pytest.raises(ValueError, match="SHA256"):
        validate_register(register, catalog)


def test_diff_separates_quote_link_classification_and_policy_changes(sample):
    old, _ = sample
    new = copy.deepcopy(old)
    binding = new["bindings"][0]
    binding.update(review_status="in_progress", policy_sha256=OTHER, manifest_sha256=OTHER)
    new["classification_revision"] = OTHER
    binding["obligations"][0]["requirement"] += " "
    binding["obligations"][1].update(check_ids=["replacement"], primary_evidence="relationship")
    report = diff_registers(old, summarize(new))
    assert not report["preserved"]
    for name in ("quote_changes", "check_link_changes", "classification_changes",
                 "review_status_changes", "policy_revision_changes", "manifest_revision_changes"):
        assert len(report[name]) == 1
    assert report["quote_changes"][0]["old"] == "Keep  exact\nquotes."
    assert report["classification_revision_change"] == {"old": HASH, "new": OTHER}
    assert report["additions"] == report["removals"] == []


def test_identity_replacement_fails_even_with_same_denominator_and_quote(sample):
    old, _ = sample
    new = copy.deepcopy(old)
    new["bindings"][0]["obligations"][2]["id"] = "acceptance_criteria-2"
    report = diff_registers(old, new)
    assert report["denominator"] == {"old": 3, "new": 3}
    assert not report["preserved"]
    assert len(report["additions"]) == len(report["removals"]) == 1
    assert report["quote_changes"] == []


def test_addition_and_removal_denominators(sample):
    old, _ = sample
    smaller = copy.deepcopy(old)
    smaller["bindings"][0]["obligations"].pop()
    summarize(smaller)
    assert not diff_registers(old, smaller)["preserved"]
    assert diff_registers(old, smaller)["denominator"]["new"] == 2
    assert len(diff_registers(smaller, old)["additions"]) == 1


def test_order_not_identity_and_metadata_not_approval(sample):
    old, _ = sample
    new = copy.deepcopy(old)
    new["bindings"][0]["obligations"].reverse()
    new["bindings"][0]["review_status"] = "a recorded status, not verified"
    report = diff_registers(old, new)
    assert report["preserved"]
    assert report["review_status_changes"]
    assert "not reviewed semantic coverage" in report["notice"]


def test_binding_identity_is_part_of_frozen_denominator(sample):
    old, _ = sample
    new = copy.deepcopy(old)
    new["bindings"][0]["target"] = "another-target"
    report = diff_registers(old, summarize(new))
    assert not report["preserved"]
    assert len(report["additions"]) == len(report["removals"]) == 3


def test_check_link_order_is_not_a_change(sample):
    register, catalog = sample
    register["bindings"][0]["obligations"][1]["check_ids"].append("check-2")
    catalog["bindings"][0]["checks"].append(
        {"id": "check-2", "requirement_quote": "router: one"}
    )
    summarize(register)
    validate_register(register, catalog)
    other = copy.deepcopy(register)
    other["bindings"][0]["obligations"][1]["check_ids"].reverse()
    assert diff_registers(register, other)["check_link_changes"] == []


def cli_inputs(tmp_path, sample):
    args = []
    for flag, value in (("baseline", sample[0]), ("register", sample[0]),
                        ("baseline-catalog", sample[1]), ("catalog", sample[1])):
        path = tmp_path / f"{flag}.json"
        path.write_text(json.dumps(value), encoding="utf-8")
        args.extend([f"--{flag}", str(path)])
        if "catalog" in flag:
            args.extend([f"--{flag}-sha256", hashlib.sha256(path.read_bytes()).hexdigest()])
    return args


def test_cli_readonly_success_and_drift_stdout_json(tmp_path, sample, capsys):
    args = cli_inputs(tmp_path, sample)
    before = {path.name: path.read_bytes() for path in tmp_path.iterdir()}
    assert main(args) == 0
    output = capsys.readouterr()
    assert json.loads(output.out)["preserved"]
    assert not output.err
    assert before == {path.name: path.read_bytes() for path in tmp_path.iterdir()}
    candidate = sample[0]
    candidate["bindings"][0]["obligations"][0]["requirement"] += " "
    (tmp_path / "register.json").write_text(json.dumps(candidate), encoding="utf-8")
    assert main(args) == 1
    output = capsys.readouterr()
    assert not json.loads(output.out)["preserved"]
    assert not output.err


@pytest.mark.parametrize("kind", ["pin", "missing", "json", "duplicate", "nan", "shape", "reference"])
def test_cli_input_errors_are_stderr_exit2(tmp_path, sample, capsys, kind):
    args = cli_inputs(tmp_path, sample)
    candidate = tmp_path / "register.json"
    if kind == "pin":
        (tmp_path / "catalog.json").write_text("{}")
    elif kind == "missing":
        candidate.unlink()
    elif kind == "json":
        candidate.write_text("{")
    elif kind == "duplicate":
        candidate.write_text('{"schema_version":1,"schema_version":1}')
    elif kind == "nan":
        candidate.write_text('{"schema_version":NaN}')
    elif kind == "shape":
        candidate.write_text("[]")
    else:
        sample[0]["bindings"][0]["obligations"][1]["check_ids"] = ["missing"]
        candidate.write_text(json.dumps(sample[0]), encoding="utf-8")
    assert main(args) == 2
    output = capsys.readouterr()
    assert output.out == ""
    assert "obligation validation error:" in output.err


def test_cli_usage_error_is_stderr_exit2(capsys):
    with pytest.raises(SystemExit) as error:
        main([])
    assert error.value.code == 2
    output = capsys.readouterr()
    assert not output.out
    assert "required" in output.err


def test_module_cli_process_exit_and_help(tmp_path, sample):
    args = cli_inputs(tmp_path, sample)
    candidate = sample[0]
    candidate["bindings"][0]["obligations"][0]["requirement"] += " "
    (tmp_path / "register.json").write_text(json.dumps(candidate), encoding="utf-8")
    env = dict(os.environ)
    result = subprocess.run(
        [sys.executable, "-m", "network_simulation.obligation_validation", *args],
        capture_output=True, text=True, env=env, check=False,
    )
    assert result.returncode == 1
    assert json.loads(result.stdout)["quote_changes"]
    assert not result.stderr
    help_result = subprocess.run(
        [sys.executable, "-m", "network_simulation.obligation_validation", "--help"],
        capture_output=True, text=True, env=env, check=False,
    )
    assert help_result.returncode == 0
    assert "--baseline-catalog-sha256" in help_result.stdout
