import hashlib
import json

import pytest

from network_simulation.review_validation import main, validate_packet


def save(path, value):
    path.write_text(json.dumps(value), encoding="utf-8")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


@pytest.fixture
def handoff(tmp_path):
    source = tmp_path / "input.txt"
    source.write_text("Synthetic input, not study evidence.", encoding="utf-8")
    unit_id = "NET-11:aws-terraform:acceptance_criteria-2"
    packet = {
        "schema_version": 1, "record_kind": "subnet_policy_semantics_review_packet",
        "adapter": "input.txt", "inputs": [{"path": "input.txt", "sha256": sha(source)}],
        "scenarios": {"NET-11": {}}, "supplemental_property_scopes": {"parent_link": "Declared link only."},
        "units": [{
            "unit_id": unit_id, "scenario_id": "NET-11", "target": "aws-terraform",
            "requirement_id": "acceptance_criteria-2", "requirement": "Synthetic parent requirement.",
            "supplemental_property_ids": ["parent_link"], "existing_partial_checks": [],
        }],
        "bindings": [{
            "scenario_id": "NET-11", "target": "aws-terraform", "unit_ids": [unit_id],
            "policy_manifest": "input.txt", "reference_packet": "input.txt",
        }],
        "control_families": [{"id": "known_parent", "file": "input.txt", "test_functions": ["test_parent"]}],
        "counts": {"entries": 1, "bindings": 1, "scenarios": 1, "supplemental_properties": 1,
                   "previously_linked_entries": 0, "control_families": 1},
    }
    packet_path = tmp_path / "packet.json"
    save(packet_path, packet)
    review = {
        "schema_version": 1, "record_kind": "independent_subnet_semantics_review_template",
        "packet": "packet.json", "packet_sha256": sha(packet_path),
        "reviewer_slot": "A", "status": "not_reviewed",
        "unit_findings": [{
            "unit_id": unit_id, "assessment": None, "property_assessments": {"parent_link": None},
        }],
        "control_findings": [{"control_family_id": "known_parent", "assessment": None}],
        "overall_assessment": None,
    }
    review_path = tmp_path / "review.json"
    save(review_path, review)
    return tmp_path, packet_path, packet, review_path, review


def test_pending_template_validation_is_read_only_and_not_approval(handoff, capsys):
    root, packet, _, review, _ = handoff
    before = {path: path.read_bytes() for path in root.iterdir()}
    assert main(["--root", str(root), "--packet", str(packet), "--review", str(review)]) == 0
    output = json.loads(capsys.readouterr().out)
    assert output["reviews"] == [{"slot": "A", "status": "not_reviewed", "complete": False}]
    assert output["validation"] == "passed"
    assert "not semantic approval" in output["scope"]
    assert {path: path.read_bytes() for path in root.iterdir()} == before


@pytest.mark.parametrize("change", ["modified", "missing", "invalid_digest", "duplicate"])
def test_input_errors_are_explicit(handoff, change):
    root, path, packet, _, _ = handoff
    if change == "modified":
        (root / "input.txt").write_text("changed", encoding="utf-8")
    elif change == "missing":
        (root / "input.txt").unlink()
    elif change == "invalid_digest":
        packet["inputs"][0]["sha256"] = "not-a-digest"
    else:
        packet["inputs"].append(dict(packet["inputs"][0]))
    save(path, packet)
    with pytest.raises(ValueError):
        validate_packet(root, path)


@pytest.mark.parametrize("path", ["..\\outside.txt", "../outside.txt", "C:\\outside.txt", "/outside.txt"])
def test_input_paths_cannot_escape_repository(handoff, path):
    root, packet_path, packet, _, _ = handoff
    packet["inputs"][0]["path"] = path
    save(packet_path, packet)
    with pytest.raises(ValueError, match="relative|inside the repository"):
        validate_packet(root, packet_path)


def test_windows_relative_paths_are_portable(handoff):
    root, path, packet, _, _ = handoff
    folder = root / "nested"
    folder.mkdir()
    source = folder / "input.txt"
    (root / "input.txt").rename(source)
    packet["inputs"][0]["path"] = "nested\\input.txt"
    packet["adapter"] = "nested/input.txt"
    packet["bindings"][0].update(policy_manifest="nested/input.txt", reference_packet="nested\\input.txt")
    packet["control_families"][0]["file"] = "nested\\input.txt"
    save(path, packet)
    assert validate_packet(root, path)["inputs_verified"] == 1


@pytest.mark.parametrize("change", [
    "duplicate_unit", "count", "property", "binding", "duplicate_binding",
    "missing_control", "unpinned_adapter", "duplicate_alias", "wrong_kind",
])
def test_packet_structure_must_match_declared_scope(handoff, change):
    root, path, packet, _, _ = handoff
    if change == "duplicate_unit":
        packet["units"].append(dict(packet["units"][0]))
    elif change == "count":
        packet["counts"]["entries"] = True
    elif change == "property":
        packet["units"][0]["supplemental_property_ids"].append("unknown")
    elif change == "binding":
        packet["bindings"][0]["target"] = "gcp-terraform"
    elif change == "duplicate_binding":
        duplicate = dict(packet["bindings"][0], policy_manifest="alias.txt")
        packet["bindings"].append(duplicate)
    elif change == "missing_control":
        packet["control_families"] = []
    elif change == "unpinned_adapter":
        (root / "other.txt").write_text("other", encoding="utf-8")
        packet["adapter"] = "other.txt"
    elif change == "duplicate_alias":
        packet["inputs"].append(dict(packet["inputs"][0], path=".\\input.txt"))
    else:
        packet["record_kind"] = "unrelated"
    save(path, packet)
    with pytest.raises(ValueError):
        validate_packet(root, path)


@pytest.mark.parametrize("change", [
    "hash", "packet_path", "unit", "duplicate_unit", "property", "control", "assessment", "status",
])
def test_reviewer_record_cannot_drop_or_invent_scope(handoff, change):
    root, path, _, review_path, review = handoff
    if change == "hash":
        review["packet_sha256"] = "0" * 64
    elif change == "packet_path":
        save(root / "other.json", {})
        review["packet"] = "other.json"
    elif change == "unit":
        review["unit_findings"][0]["unit_id"] = "unknown"
    elif change == "duplicate_unit":
        review["unit_findings"].append(dict(review["unit_findings"][0]))
    elif change == "property":
        review["unit_findings"][0]["property_assessments"] = {}
    elif change == "control":
        review["control_findings"][0]["control_family_id"] = "unknown"
    elif change == "assessment":
        review["unit_findings"][0]["assessment"] = "approved"
    else:
        review["status"] = "approved"
    save(review_path, review)
    with pytest.raises(ValueError):
        validate_packet(root, path, [review_path])


def complete_record(review):
    review.update(
        status="completed", reviewer_id="synthetic-reviewer", reviewer_role_and_prior_exposure="Synthetic.",
        reviewed_at="2026-12-29", input_hashes_verified_at="2026-12-29",
        independence_attestation=True, overall_assessment="unresolved", overall_rationale="Synthetic.",
    )
    for finding in review["unit_findings"]:
        finding.update(assessment="unresolved", reasoning="Synthetic.", source_evidence=["input.txt:1"])
        finding["property_assessments"] = {"parent_link": "unresolved"}
    for finding in review["control_findings"]:
        finding.update(assessment="adequate", reasoning="Synthetic.",
                       independently_proposed_expected_findings="Synthetic unknown.")


def test_complete_record_is_not_policy_approval(handoff):
    root, path, _, review_path, review = handoff
    complete_record(review)
    save(review_path, review)
    result = validate_packet(root, path, [review_path], require_complete=True)
    assert result["reviews"][0]["complete"] is True
    assert "not semantic approval" in result["scope"]


@pytest.mark.parametrize("change", ["pending", "null_property", "no_reason", "no_evidence", "no_attestation"])
def test_completion_check_does_not_promote_blank_records(handoff, change):
    root, path, _, review_path, review = handoff
    complete_record(review)
    if change == "pending":
        review["status"] = "not_reviewed"
    elif change == "null_property":
        review["unit_findings"][0]["property_assessments"]["parent_link"] = None
    elif change == "no_reason":
        review["unit_findings"][0]["reasoning"] = " "
    elif change == "no_evidence":
        review["unit_findings"][0]["source_evidence"] = []
    else:
        review["independence_attestation"] = False
    save(review_path, review)
    with pytest.raises(ValueError):
        validate_packet(root, path, [review_path], require_complete=True)


def test_duplicate_slots_and_absent_reviews_are_errors(handoff):
    root, path, _, review_path, _ = handoff
    with pytest.raises(ValueError, match="Duplicate reviewer slots"):
        validate_packet(root, path, [review_path, review_path])
    with pytest.raises(ValueError, match="requires at least one"):
        validate_packet(root, path, require_complete=True)


def test_completed_status_cannot_bypass_completeness_without_flag(handoff):
    root, path, _, review_path, review = handoff
    review["status"] = "completed"
    save(review_path, review)
    with pytest.raises(ValueError, match="assessment"):
        validate_packet(root, path, [review_path])


@pytest.mark.parametrize("value", [[], {"schema_version": 1, "record_kind": "wrong"}])
def test_cli_rejects_wrong_document_shapes(tmp_path, capsys, value):
    path = tmp_path / "packet.json"
    save(path, value)
    with pytest.raises(SystemExit) as error:
        main(["--root", str(tmp_path), "--packet", str(path)])
    assert error.value.code == 2
    output = capsys.readouterr()
    assert output.out == ""
    assert "Review validation failed:" in output.err


def test_cli_reports_malformed_json_without_success_output(tmp_path, capsys):
    path = tmp_path / "packet.json"
    path.write_text("{", encoding="utf-8")
    with pytest.raises(SystemExit) as error:
        main(["--root", str(tmp_path), "--packet", str(path)])
    assert error.value.code == 2
    output = capsys.readouterr()
    assert output.out == ""
    assert "Review validation failed:" in output.err
