"""Read-only integrity and structural validation for subnet review handoffs."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path, PureWindowsPath
from typing import Any

ASSESSMENTS = {"adequate", "needs_revision", "unresolved"}


def _object(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise TypeError(f"{label} must be an object.")
    return value


def _text(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} must be a nonempty string.")
    return value


def _load(path: Path) -> dict[str, Any]:
    return _object(json.loads(path.read_text(encoding="utf-8")), str(path))


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _relative_file(root: Path, value: Any) -> Path:
    text = _text(value, "Input path")
    windows = PureWindowsPath(text)
    if windows.drive or windows.root or Path(text).is_absolute():
        raise ValueError(f"Input path must be repository-relative: {text}")
    path = root.joinpath(*windows.parts).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError(f"Input must resolve to a file inside the repository: {text}")
    return path


def _rows(value: Any, key: str, label: str) -> dict[str, dict[str, Any]]:
    if not isinstance(value, list) or not value:
        raise ValueError(f"{label} must be a nonempty list.")
    rows = {}
    for entry in value:
        row = _object(entry, label)
        identifier = _text(row.get(key), f"{label}.{key}")
        if identifier in rows:
            raise ValueError(f"Duplicate {label} identity: {identifier}")
        rows[identifier] = row
    return rows


def _strings(value: Any, label: str) -> set[str]:
    if not isinstance(value, list) or not value:
        raise ValueError(f"{label} must be a nonempty list.")
    result = {_text(item, label) for item in value}
    if len(result) != len(value):
        raise ValueError(f"{label} contains duplicates.")
    return result


def _count(counts: dict[str, Any], key: str, expected: int) -> None:
    value = counts.get(key)
    if type(value) is not int or value != expected:
        raise ValueError(f"Packet count {key} must be {expected}.")


def _assessment(value: Any, label: str, complete: bool) -> None:
    if value is None and not complete:
        return
    if not isinstance(value, str) or value not in ASSESSMENTS:
        raise ValueError(f"{label} must be an assessment{' (not null)' if complete else ' or null'}.")


def _findings(value: Any, expected: set[str], label: str, complete: bool) -> None:
    row = _object(value, label)
    if set(row) != expected:
        raise ValueError(f"{label} must contain exactly the packet's property IDs.")
    for key, assessment in row.items():
        _assessment(assessment, f"{label}.{key}", complete)


def validate_review(
    packet: dict[str, Any], packet_path: Path, review_path: Path, *, require_complete: bool = False,
) -> dict[str, Any]:
    """Validate recorded fields, not their truth, reviewer expertise or independence."""
    review = _load(review_path)
    if (
        type(review.get("schema_version")) is not int or review["schema_version"] != 1
        or review.get("record_kind") != "independent_subnet_semantics_review_template"
    ):
        raise ValueError("Unsupported review record kind or schema version.")
    if review.get("packet_sha256") != _sha256(packet_path):
        raise ValueError("Review packet hash does not match the supplied packet.")
    reference = _text(review.get("packet"), "Review packet reference")
    referenced = _relative_file(review_path.resolve().parent, reference)
    if referenced != packet_path.resolve():
        raise ValueError("Review references a different packet path.")
    if review.get("reviewer_slot") not in ("A", "B"):
        raise ValueError("Reviewer slot must be A or B.")
    if review.get("status") not in ("not_reviewed", "in_progress", "completed"):
        raise ValueError("Unsupported review status.")
    complete = require_complete or review["status"] == "completed"
    if require_complete and review["status"] != "completed":
        raise ValueError("A completed review record is required.")
    units = {unit["unit_id"]: unit for unit in packet["units"]}
    findings = _rows(review.get("unit_findings"), "unit_id", "Review units")
    if set(findings) != set(units):
        raise ValueError("Review must contain exactly the packet's unit IDs.")
    for key, finding in findings.items():
        _assessment(finding.get("assessment"), f"{key}.assessment", complete)
        _findings(
            finding.get("property_assessments"), set(units[key]["supplemental_property_ids"]),
            f"{key}.property_assessments", complete,
        )
        if complete:
            _text(finding.get("reasoning"), f"{key}.reasoning")
            if not isinstance(finding.get("source_evidence"), list) or not finding["source_evidence"]:
                raise ValueError(f"{key} requires source evidence.")
    controls = _rows(review.get("control_findings"), "control_family_id", "Review controls")
    if set(controls) != {family["id"] for family in packet["control_families"]}:
        raise ValueError("Review must contain exactly the packet's control-family IDs.")
    for key, finding in controls.items():
        _assessment(finding.get("assessment"), f"{key}.assessment", complete)
        if complete:
            _text(finding.get("reasoning"), f"{key}.reasoning")
            _text(
                finding.get("independently_proposed_expected_findings"),
                f"{key}.independently_proposed_expected_findings",
            )
    _assessment(review.get("overall_assessment"), "Overall assessment", complete)
    if complete:
        for key in (
            "reviewer_id", "reviewer_role_and_prior_exposure", "reviewed_at",
            "input_hashes_verified_at", "overall_rationale",
        ):
            _text(review.get(key), key)
        if review.get("independence_attestation") is not True:
            raise ValueError("A recorded independence attestation is required; it is not verified by this tool.")
    return {"slot": review["reviewer_slot"], "status": review["status"], "complete": complete}


def validate_packet(
    root: Path, packet_path: Path, reviews: list[Path] | None = None, *, require_complete: bool = False,
) -> dict[str, Any]:
    """Check a packet and optional reviewer records without writing any files."""
    root = root.resolve()
    packet_path = packet_path.resolve()
    packet = _load(packet_path)
    if (
        type(packet.get("schema_version")) is not int or packet["schema_version"] != 1
        or packet.get("record_kind") != "subnet_policy_semantics_review_packet"
    ):
        raise ValueError("Unsupported packet kind or schema version.")
    inputs = _rows(packet.get("inputs"), "path", "Packet inputs")
    pinned = set()
    for name, item in inputs.items():
        path = _relative_file(root, name)
        if path in pinned:
            raise ValueError(f"Duplicate resolved input path: {name}")
        pinned.add(path)
        expected = item.get("sha256")
        if not isinstance(expected, str) or not re.fullmatch(r"[a-f0-9]{64}", expected):
            raise ValueError(f"Invalid input SHA-256: {name}")
        if _sha256(path) != expected:
            raise ValueError(f"Input hash mismatch: {name}")
    if _relative_file(root, packet.get("adapter")) not in pinned:
        raise ValueError("Adapter must be a pinned input.")
    units = _rows(packet.get("units"), "unit_id", "Packet units")
    scopes = _object(packet.get("supplemental_property_scopes"), "Property scopes")
    scenarios = _object(packet.get("scenarios"), "Scenarios")
    property_count = 0
    linked_count = 0
    for identifier, unit in units.items():
        identity = [_text(unit.get(key), key) for key in ("scenario_id", "target", "requirement_id")]
        if identifier != ":".join(identity) or identity[0] not in scenarios:
            raise ValueError(f"Invalid unit identity: {identifier}")
        _text(unit.get("requirement"), f"{identifier}.requirement")
        properties = _strings(unit.get("supplemental_property_ids"), f"{identifier}.properties")
        if not properties <= scopes.keys():
            raise ValueError(f"Unknown property scope in {identifier}.")
        property_count += len(properties)
        checks = unit.get("existing_partial_checks")
        if not isinstance(checks, list):
            raise TypeError(f"{identifier}.existing_partial_checks must be a list.")
        linked_count += bool(checks)
    bindings = _rows(packet.get("bindings"), "policy_manifest", "Packet bindings")
    covered = set()
    identities = set()
    for binding in bindings.values():
        identity = (_text(binding.get("scenario_id"), "Binding scenario"), _text(binding.get("target"), "Binding target"))
        if identity in identities:
            raise ValueError("Duplicate scenario/target binding.")
        identities.add(identity)
        selected = _strings(binding.get("unit_ids"), "Binding units")
        if not selected <= units.keys() or selected & covered:
            raise ValueError("Binding has unknown or repeated units.")
        if any((units[key]["scenario_id"], units[key]["target"]) != identity for key in selected):
            raise ValueError("Binding unit identity mismatch.")
        covered.update(selected)
        for key in ("policy_manifest", "reference_packet"):
            if _relative_file(root, binding.get(key)) not in pinned:
                raise ValueError(f"Binding {key} must be a pinned input.")
    if covered != units.keys() or {identity[0] for identity in identities} != scenarios.keys():
        raise ValueError("Bindings must cover exactly the packet units and scenarios.")
    controls = _rows(packet.get("control_families"), "id", "Packet controls")
    for control in controls.values():
        if _relative_file(root, control.get("file")) not in pinned:
            raise ValueError("Control file must be a pinned input.")
        _strings(control.get("test_functions"), "Control test functions")
    counts = _object(packet.get("counts"), "Packet counts")
    for key, value in {
        "entries": len(units), "bindings": len(bindings), "scenarios": len(scenarios),
        "supplemental_properties": property_count, "previously_linked_entries": linked_count,
        "control_families": len(controls),
    }.items():
        _count(counts, key, value)
    if require_complete and not reviews:
        raise ValueError("--require-complete requires at least one --review.")
    records = [
        validate_review(packet, packet_path, review, require_complete=require_complete)
        for review in (reviews or [])
    ]
    if len({record["slot"] for record in records}) != len(records):
        raise ValueError("Duplicate reviewer slots; supply at most one record per slot.")
    return {
        "validation": "passed", "inputs_verified": len(pinned), "units": len(units),
        "properties": property_count, "reviews": records,
        "scope": "Integrity and structure only; not semantic approval or verified reviewer independence.",
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True, help="Repository root for pinned relative input paths.")
    parser.add_argument("--packet", type=Path, required=True)
    parser.add_argument("--review", type=Path, action="append", default=[])
    parser.add_argument("--require-complete", action="store_true", help="Reject pending/incomplete review records.")
    args = parser.parse_args(argv)
    try:
        result = validate_packet(args.root, args.packet, args.review, require_complete=args.require_complete)
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Review validation failed: {error}\n")
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
