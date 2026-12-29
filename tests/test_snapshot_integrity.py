import copy
import json

import pytest
from test_review_validation import complete_record, handoff, save, sha  # noqa: F401

from network_simulation.snapshot_integrity import main, verify_snapshot


@pytest.fixture
def snapshot(request):
    root, packet_path, packet, review_path, review = request.getfixturevalue("handoff")
    document = {
        "schema_version": 1, "record_kind": "evaluation_snapshot", "snapshot_id": "synthetic-v1",
        "packet": {"path": packet_path.name, "sha256": sha(packet_path)},
        "reviews": [{"path": review_path.name, "sha256": sha(review_path)}],
        "approval": None,
    }
    path = root / "snapshot.json"
    save(path, document)
    return root, path, document, packet_path, packet, review_path, review


def recorded_snapshot(snapshot):
    root, path, document, packet_path, packet, review_path, review = snapshot
    complete_record(review)
    review["overall_assessment"] = "adequate"
    for finding in review["unit_findings"]:
        finding["assessment"] = "adequate"
        finding["property_assessments"] = {key: "adequate" for key in finding["property_assessments"]}
    review["reviewer_id"] = "synthetic-A"
    save(review_path, review)
    b = copy.deepcopy(review)
    b.update(reviewer_slot="B", reviewer_id="synthetic-B")
    b_path = root / "review-B.json"
    save(b_path, b)
    document["reviews"] = [
        {"path": review_path.name, "sha256": sha(review_path)},
        {"path": b_path.name, "sha256": sha(b_path)},
    ]
    approval = {
        "schema_version": 1, "record_kind": "evaluation_scope_approval",
        "packet_sha256": sha(packet_path), "review_sha256": {"A": sha(review_path), "B": sha(b_path)},
        "approved_unit_ids": [packet["units"][0]["unit_id"]], "exclusions": [],
        "approver_id": "synthetic-coordinator", "approved_at": "2026-12-29", "rationale": "Synthetic only.",
    }
    approval_path = root / "approval.json"
    save(approval_path, approval)
    document["approval"] = {"path": approval_path.name, "sha256": sha(approval_path)}
    save(path, document)
    return approval_path, approval, b_path, b


def test_pending_snapshot_verifies_bindings_without_granting_approval(snapshot):
    root, path, _, *_ = snapshot
    before = {item: item.read_bytes() for item in root.iterdir()}
    result = verify_snapshot(root, path)
    assert result["integrity"] == "passed"
    assert result["recorded_approval"] is None
    assert result["scoring_authorized"] is False
    assert {item: item.read_bytes() for item in root.iterdir()} == before


def test_pending_snapshot_can_have_no_reviews_but_cannot_claim_approval(snapshot):
    root, path, document, *_ = snapshot
    document["reviews"] = []
    save(path, document)
    assert verify_snapshot(root, path)["reviews"] == []
    with pytest.raises(ValueError, match="required"):
        verify_snapshot(root, path, require_recorded_approval=True)


def test_recorded_scope_is_not_authority_or_scoring_authorization(snapshot):
    root, path, *_ = snapshot
    recorded_snapshot(snapshot)
    result = verify_snapshot(root, path, require_recorded_approval=True)
    assert result["recorded_approval"]["approved_unit_ids"]
    assert result["recorded_approval"]["authority_verified"] is False
    assert result["scoring_authorized"] is False


@pytest.mark.parametrize("role", ["adapter", "policy_manifest", "control"])
def test_changed_pinned_role_invalidates_snapshot(snapshot, role):
    root, path, document, packet_path, packet, _, _ = snapshot
    file = root / f"{role}.txt"
    file.write_text("original", encoding="utf-8")
    packet["inputs"].append({"path": file.name, "sha256": sha(file)})
    if role == "adapter":
        packet["adapter"] = file.name
    elif role == "control":
        packet["control_families"][0]["file"] = file.name
    else:
        packet["bindings"][0][role] = file.name
    save(packet_path, packet)
    document.update(packet={"path": packet_path.name, "sha256": sha(packet_path)}, reviews=[])
    save(path, document)
    file.write_text("changed", encoding="utf-8")
    with pytest.raises(ValueError, match="hash mismatch"):
        verify_snapshot(root, path)


def test_new_packet_revision_requires_new_review_bindings(snapshot):
    root, path, document, packet_path, packet, *_ = snapshot
    packet["units"][0]["requirement"] = "New synthetic requirement revision."
    save(packet_path, packet)
    document["packet"]["sha256"] = sha(packet_path)
    save(path, document)
    with pytest.raises(ValueError, match="packet hash"):
        verify_snapshot(root, path)


@pytest.mark.parametrize("change", ["packet", "review", "scope", "unaccounted", "unresolved", "same_id"])
def test_recorded_approval_cannot_bypass_scope_or_review_binding(snapshot, change):
    root, path, document, _, _, _review_path, review = snapshot
    approval_path, approval, b_path, b = recorded_snapshot(snapshot)
    if change == "packet":
        approval["packet_sha256"] = "0" * 64
    elif change == "review":
        approval["review_sha256"]["A"] = "0" * 64
    elif change == "scope":
        approval["approved_unit_ids"] = ["unknown"]
    elif change == "unaccounted":
        approval["approved_unit_ids"].append(approval["approved_unit_ids"][0])
    else:
        if change == "same_id":
            b["reviewer_id"] = review["reviewer_id"]
        else:
            b["unit_findings"][0]["assessment"] = "unresolved"
        save(b_path, b)
        document["reviews"][1]["sha256"] = sha(b_path)
        approval["review_sha256"]["B"] = sha(b_path)
    save(approval_path, approval)
    document["approval"]["sha256"] = sha(approval_path)
    save(path, document)
    with pytest.raises(ValueError):
        verify_snapshot(root, path)


def test_partial_approval_requires_explicit_exclusions(snapshot):
    root, path, document, packet_path, packet, _review_path, review = snapshot
    extra = copy.deepcopy(packet["units"][0])
    extra.update(unit_id="NET-11:aws-terraform:acceptance_criteria-3", requirement_id="acceptance_criteria-3")
    packet["units"].append(extra)
    packet["bindings"][0]["unit_ids"].append(extra["unit_id"])
    packet["counts"].update(entries=2, supplemental_properties=2)
    save(packet_path, packet)
    document["packet"]["sha256"] = sha(packet_path)
    extra_finding = copy.deepcopy(review["unit_findings"][0])
    extra_finding["unit_id"] = extra["unit_id"]
    review["unit_findings"].append(extra_finding)
    review["packet_sha256"] = sha(packet_path)
    approval_path, approval, _, _ = recorded_snapshot(snapshot)
    with pytest.raises(ValueError, match="explicitly"):
        verify_snapshot(root, path)
    approval["exclusions"] = [{"unit_id": extra["unit_id"], "reason": "Synthetic deferred scope."}]
    save(approval_path, approval)
    document["approval"]["sha256"] = sha(approval_path)
    save(path, document)
    assert len(verify_snapshot(root, path)["recorded_approval"]["exclusions"]) == 1


@pytest.mark.parametrize("change", ["path_escape", "digest", "duplicate_slot", "schema"])
def test_invalid_snapshot_references_and_shapes_are_explicit_errors(snapshot, change):
    root, path, document, *_ = snapshot
    if change == "path_escape":
        document["packet"]["path"] = "..\\outside.json"
    elif change == "digest":
        document["reviews"][0]["sha256"] = "invalid"
    elif change == "duplicate_slot":
        document["reviews"].append(dict(document["reviews"][0]))
    else:
        document["schema_version"] = True
    save(path, document)
    with pytest.raises(ValueError):
        verify_snapshot(root, path)


def test_cli_json_success_and_explicit_failure_without_success_output(snapshot, capsys):
    root, path, *_ = snapshot
    args = ["--root", str(root), "--snapshot", str(path)]
    assert main(args) == 0
    assert json.loads(capsys.readouterr().out)["scoring_authorized"] is False
    with pytest.raises(SystemExit) as error:
        main([*args, "--require-recorded-approval"])
    assert error.value.code == 2
    output = capsys.readouterr()
    assert output.out == ""
    assert "Snapshot verification failed" in output.err
