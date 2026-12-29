"""Compare recorded A/B semantics reviews without adjudicating or approving them."""

from __future__ import annotations

import argparse
import json
from collections import Counter
from fractions import Fraction
from pathlib import Path
from typing import Any

from network_simulation.review_validation import (
    ASSESSMENTS,
    _load,
    _sha256,
    _text,
    validate_packet,
)


def _comparison(identity: dict[str, str], a: Any, b: Any) -> dict[str, Any]:
    outcome = "pending" if a is None or b is None else "agreement" if a == b else "disagreement"
    return {**identity, "A": a, "B": b, "outcome": outcome}


def _summarize(items: list[dict[str, Any]]) -> dict[str, Any]:
    joint = [item for item in items if item["outcome"] != "pending"]
    n = len(joint)
    agreements = sum(item["outcome"] == "agreement" for item in joint)
    marginals = {slot: Counter(item[slot] for item in joint) for slot in ("A", "B")}
    observed = Fraction(agreements, n) if n else None
    expected = (
        sum(Fraction(marginals["A"][label] * marginals["B"][label], n * n) for label in ASSESSMENTS)
        if n else None
    )
    kappa = (
        float((observed - expected) / (1 - expected))
        if observed is not None and expected != 1 else None
    )
    return {
        "total": len(items), "jointly_reviewed": n,
        "agreements": agreements, "disagreements": n - agreements,
        "pending": len(items) - n,
        "unreviewed_by_slot": {slot: sum(item[slot] is None for item in items) for slot in ("A", "B")},
        "joint_label_counts": {
            slot: {label: marginals[slot][label] for label in sorted(ASSESSMENTS)}
            for slot in ("A", "B")
        },
        "raw_agreement": float(observed) if observed is not None else None,
        "cohens_kappa": kappa,
        "kappa_undefined_reason": (
            "no_jointly_reviewed_items" if not n else "constant_marginals" if expected == 1 else None
        ),
        "items": items,
    }


def compare_reviews(
    root: Path, packet_path: Path, review_paths: list[Path], *, require_complete: bool = False,
) -> dict[str, Any]:
    """Keep entry, property and control agreement as separate populations."""
    if len(review_paths) != 2:
        raise ValueError("Supply exactly two review records, one per A/B slot.")
    paths = [packet_path, *review_paths]
    original_hashes = [_sha256(path) for path in paths]
    packet = _load(packet_path)
    reviews = [_load(path) for path in review_paths]
    validation = validate_packet(root, packet_path, review_paths, require_complete=require_complete)
    if original_hashes != [_sha256(path) for path in paths]:
        raise ValueError("Packet or review changed during comparison.")
    by_slot = {review["reviewer_slot"]: review for review in reviews}
    if set(by_slot) != {"A", "B"}:
        raise ValueError("One A record and one B record are required.")
    reviewer_ids = {
        slot: _text(review["reviewer_id"], "Reviewer ID").strip()
        if review.get("reviewer_id") is not None else None
        for slot, review in by_slot.items()
    }
    if reviewer_ids["A"] is not None and reviewer_ids["A"] == reviewer_ids["B"]:
        raise ValueError("A/B records must not declare the same reviewer ID.")
    units = {
        slot: {item["unit_id"]: item for item in review["unit_findings"]}
        for slot, review in by_slot.items()
    }
    controls = {
        slot: {item["control_family_id"]: item for item in review["control_findings"]}
        for slot, review in by_slot.items()
    }
    entries, properties, families = [], [], []
    for unit in sorted(packet["units"], key=lambda row: row["unit_id"]):
        key = unit["unit_id"]
        entries.append(_comparison(
            {"unit_id": key}, units["A"][key].get("assessment"), units["B"][key].get("assessment"),
        ))
        for prop in sorted(unit["supplemental_property_ids"]):
            properties.append(_comparison(
                {"unit_id": key, "property_id": prop},
                units["A"][key]["property_assessments"][prop],
                units["B"][key]["property_assessments"][prop],
            ))
    for key in sorted(controls["A"]):
        families.append(_comparison(
            {"control_family_id": key}, controls["A"][key].get("assessment"), controls["B"][key].get("assessment"),
        ))
    groups = {"entries": entries, "properties": properties, "controls": families}
    overall = _comparison({}, by_slot["A"].get("overall_assessment"), by_slot["B"].get("overall_assessment"))
    for slot, review in by_slot.items():
        if review["status"] == "not_reviewed" and any(
            item[slot] is not None for items in (*groups.values(), [overall]) for item in items
        ):
            raise ValueError(f"Slot {slot} has judgments but status not_reviewed.")
    return {
        "schema_version": 1, "record_kind": "subnet_review_comparison",
        "packet_sha256": original_hashes[0],
        "reviews": {
            review["reviewer_slot"]: {
                "sha256": original_hashes[index + 1], "reviewer_id": reviewer_ids[review["reviewer_slot"]],
                "status": review["status"],
            }
            for index, review in enumerate(reviews)
        },
        "provisional": any(not record["complete"] for record in validation["reviews"]),
        **{name: _summarize(items) for name, items in groups.items()},
        "overall": overall,
        "follow_up_queue": [
            {"level": level, **item}
            for level, items in (*groups.items(), ("overall", [overall]))
            for item in items
            if item["outcome"] != "agreement" or item["A"] != "adequate"
        ],
        "scope": (
            "Recorded pre-adjudication labels only; not verified independence, semantic approval, "
            "candidate accuracy or scoring authorization. Property/control populations are not pooled with entries."
        ),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True, type=Path)
    parser.add_argument("--packet", required=True, type=Path)
    parser.add_argument("--review", required=True, action="append", type=Path)
    parser.add_argument("--require-complete", action="store_true")
    args = parser.parse_args(argv)
    try:
        report = compare_reviews(args.root, args.packet, args.review, require_complete=args.require_complete)
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Review comparison failed: {error}\n")
    print(json.dumps(report, allow_nan=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
