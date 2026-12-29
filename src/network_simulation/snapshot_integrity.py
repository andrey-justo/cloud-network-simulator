"""Verify recorded evaluation snapshot bindings without granting approval."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

from network_simulation.review_validation import (
    _load,
    _object,
    _relative_file,
    _sha256,
    _strings,
    _text,
    validate_packet,
)


def _kind(document: dict[str, Any], kind: str) -> None:
    if type(document.get("schema_version")) is not int or document["schema_version"] != 1:
        raise ValueError(f"{kind} requires schema version 1.")
    if document.get("record_kind") != kind:
        raise ValueError(f"Expected record kind {kind}.")


def _reference(root: Path, value: Any, label: str) -> tuple[Path, str]:
    reference = _object(value, label)
    path = _relative_file(root, reference.get("path"))
    digest = reference.get("sha256")
    if not isinstance(digest, str) or re.fullmatch(r"[a-f0-9]{64}", digest) is None:
        raise ValueError(f"{label} requires a SHA-256 digest.")
    if _sha256(path) != digest:
        raise ValueError(f"{label} hash mismatch: {path.name}")
    return path, digest


def _approval_scope(
    approval: dict[str, Any], packet: dict[str, Any], packet_hash: str,
    reviews: dict[str, dict[str, Any]], review_hashes: dict[str, str],
) -> dict[str, Any]:
    _kind(approval, "evaluation_scope_approval")
    if approval.get("packet_sha256") != packet_hash or approval.get("review_sha256") != review_hashes:
        raise ValueError("Recorded approval must bind the exact packet and A/B review hashes.")
    for key in ("approver_id", "approved_at", "rationale"):
        _text(approval.get(key), key)
    approved = _strings(approval.get("approved_unit_ids"), "Approved unit IDs")
    units = {unit["unit_id"]: unit for unit in packet["units"]}
    if not approved <= units.keys():
        raise ValueError("Recorded approval contains unknown unit IDs.")
    exclusions = approval.get("exclusions")
    if not isinstance(exclusions, list):
        raise TypeError("Approval exclusions must be a list.")
    excluded = set()
    for value in exclusions:
        row = _object(value, "Exclusion")
        key = _text(row.get("unit_id"), "Excluded unit ID")
        _text(row.get("reason"), "Exclusion reason")
        if key in excluded or key not in units or key in approved:
            raise ValueError("Exclusions must be unique known units outside the approved scope.")
        excluded.add(key)
    if approved | excluded != units.keys():
        raise ValueError("Every packet unit must be explicitly approved or excluded.")
    for slot, review in reviews.items():
        for finding in review["unit_findings"]:
            if finding["unit_id"] in approved and (
                finding.get("assessment") != "adequate"
                or any(value != "adequate" for value in finding["property_assessments"].values())
            ):
                raise ValueError(f"Slot {slot} has nonadequate findings inside the recorded approval scope.")
        if any(finding.get("assessment") != "adequate" for finding in review["control_findings"]):
            raise ValueError(f"Slot {slot} has nonadequate control findings; this schema cannot adjudicate them.")
    return {
        "approved_unit_ids": sorted(approved), "exclusions": exclusions,
        "recorded_approver_id": approval["approver_id"], "recorded_at": approval["approved_at"],
        "authority_verified": False,
    }


def verify_snapshot(
    root: Path, snapshot_path: Path, *, require_recorded_approval: bool = False,
) -> dict[str, Any]:
    """Validate byte/identity consistency, not human authority or semantic truth."""
    root = root.resolve()
    initial_snapshot_hash = _sha256(snapshot_path)
    snapshot = _load(snapshot_path)
    _kind(snapshot, "evaluation_snapshot")
    identifier = _text(snapshot.get("snapshot_id"), "Snapshot ID")
    packet_path, packet_hash = _reference(root, snapshot.get("packet"), "Packet")
    packet = _load(packet_path)
    references = snapshot.get("reviews")
    if not isinstance(references, list):
        raise TypeError("Snapshot reviews must be a list.")
    approval_ref = snapshot.get("approval")
    if require_recorded_approval and approval_ref is None:
        raise ValueError("A recorded approval reference is required; this tool cannot create one.")
    paths, hashes, reviews = [], {}, {}
    seen = {packet_path, snapshot_path.resolve()}
    for reference in references:
        path, digest = _reference(root, reference, "Review")
        if path in seen:
            raise ValueError("Snapshot references must resolve to distinct files.")
        seen.add(path)
        review = _load(path)
        slot = review.get("reviewer_slot")
        if not isinstance(slot, str) or slot not in ("A", "B") or slot in reviews:
            raise ValueError("Snapshot requires unique A/B review slots.")
        paths.append(path)
        hashes[slot] = digest
        reviews[slot] = review
    validation = validate_packet(root, packet_path, paths, require_complete=approval_ref is not None)
    recorded = None
    approval_path = None
    if approval_ref is not None:
        if set(reviews) != {"A", "B"}:
            raise ValueError("A recorded approval requires both completed A/B records.")
        reviewer_ids = [_text(reviews[slot].get("reviewer_id"), "Reviewer ID").strip() for slot in ("A", "B")]
        if reviewer_ids[0] == reviewer_ids[1]:
            raise ValueError("A/B records must not declare the same reviewer ID.")
        approval_path, approval_hash = _reference(root, approval_ref, "Approval")
        if approval_path in seen:
            raise ValueError("Snapshot references must resolve to distinct files.")
        recorded = _approval_scope(_load(approval_path), packet, packet_hash, reviews, hashes)
    if initial_snapshot_hash != _sha256(snapshot_path) or packet_hash != _sha256(packet_path):
        raise ValueError("Snapshot or packet changed during verification.")
    for path in paths:
        if hashes[_load(path)["reviewer_slot"]] != _sha256(path):
            raise ValueError("Review changed during verification.")
    if approval_path is not None and _sha256(approval_path) != approval_hash:
        raise ValueError("Approval record changed during verification.")
    return {
        "schema_version": 1, "record_kind": "evaluation_snapshot_integrity",
        "snapshot_id": identifier, "snapshot_sha256": initial_snapshot_hash,
        "integrity": "passed", "packet_sha256": packet_hash,
        "inputs_verified": validation["inputs_verified"], "units": validation["units"],
        "review_sha256": hashes, "reviews": validation["reviews"], "recorded_approval": recorded,
        "scoring_authorized": False,
        "scope": (
            "Byte bindings and recorded scope only; not semantic approval, verified reviewer independence, "
            "approver authority or scoring authorization."
        ),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True, type=Path)
    parser.add_argument("--snapshot", required=True, type=Path)
    parser.add_argument("--require-recorded-approval", action="store_true")
    args = parser.parse_args(argv)
    try:
        result = verify_snapshot(args.root, args.snapshot, require_recorded_approval=args.require_recorded_approval)
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Snapshot verification failed: {error}\n")
    print(json.dumps(result, allow_nan=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
