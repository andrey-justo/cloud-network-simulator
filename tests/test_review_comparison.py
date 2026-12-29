import copy
import json

import pytest
from test_review_validation import complete_record, handoff, save, sha  # noqa: F401

from network_simulation.review_comparison import compare_reviews, main


@pytest.fixture
def pair(request):
    root, packet_path, packet, a_path, a = request.getfixturevalue("handoff")
    b = copy.deepcopy(a)
    b["reviewer_slot"] = "B"
    b_path = root / "review-B.json"
    save(b_path, b)
    return root, packet_path, packet, [a_path, b_path], [a, b]


def write_pair(pair, labels):
    root, packet_path, packet, paths, reviews = pair
    template = copy.deepcopy(packet["units"][0])
    packet["units"] = []
    for index in range(len(labels)):
        unit = copy.deepcopy(template)
        unit["requirement_id"] = f"acceptance_criteria-{index}"
        unit["unit_id"] = f"NET-11:aws-terraform:{unit['requirement_id']}"
        packet["units"].append(unit)
    packet["bindings"][0]["unit_ids"] = [unit["unit_id"] for unit in packet["units"]]
    packet["counts"].update(entries=len(labels), supplemental_properties=len(labels))
    save(packet_path, packet)
    for side, (path, review) in enumerate(zip(paths, reviews, strict=True)):
        original = copy.deepcopy(review["unit_findings"][0])
        review.update(status="in_progress", packet_sha256=sha(packet_path))
        review["unit_findings"] = [
            dict(copy.deepcopy(original), unit_id=unit["unit_id"], assessment=labels[index][side])
            for index, unit in enumerate(packet["units"])
        ]
        save(path, review)
    return compare_reviews(root, packet_path, paths)


def test_blank_records_produce_no_agreement_and_preserve_inputs(pair):
    root, packet, _, paths, _ = pair
    before = {path: path.read_bytes() for path in root.iterdir()}
    report = compare_reviews(root, packet, paths)
    assert report["entries"]["jointly_reviewed"] == 0
    assert report["entries"]["raw_agreement"] is None
    assert report["entries"]["cohens_kappa"] is None
    assert report["entries"]["unreviewed_by_slot"] == {"A": 1, "B": 1}
    assert report["provisional"] is True
    assert {path: path.read_bytes() for path in root.iterdir()} == before


def test_nontrivial_entry_agreement_does_not_pool_properties_or_controls(pair):
    report = write_pair(pair, [
        ("adequate", "adequate"), ("adequate", "needs_revision"),
        ("needs_revision", "needs_revision"), ("unresolved", "unresolved"),
    ])
    assert report["entries"]["jointly_reviewed"] == 4
    assert report["entries"]["raw_agreement"] == 0.75
    assert report["entries"]["cohens_kappa"] == pytest.approx(7 / 11)
    assert report["properties"]["jointly_reviewed"] == 0
    assert report["controls"]["jointly_reviewed"] == 0
    follow_up = [item for item in report["follow_up_queue"] if item["level"] == "entries"]
    assert len(follow_up) == 3
    assert {item["outcome"] for item in follow_up} == {"agreement", "disagreement"}


def test_pending_is_excluded_but_unresolved_is_a_reviewed_category(pair):
    report = write_pair(pair, [("adequate", None), ("unresolved", "adequate")])
    entries = report["entries"]
    assert entries["jointly_reviewed"] == 1
    assert entries["pending"] == 1
    assert entries["unreviewed_by_slot"] == {"A": 0, "B": 1}
    assert entries["raw_agreement"] == 0
    assert entries["joint_label_counts"]["A"]["unresolved"] == 1


def test_constant_agreement_leaves_kappa_undefined(pair):
    report = write_pair(pair, [("adequate", "adequate")])
    assert report["entries"]["raw_agreement"] == 1
    assert report["entries"]["cohens_kappa"] is None
    assert report["entries"]["kappa_undefined_reason"] == "constant_marginals"


def test_systematic_disagreement_can_have_negative_kappa(pair):
    report = write_pair(pair, [("adequate", "needs_revision"), ("needs_revision", "adequate")])
    assert report["entries"]["cohens_kappa"] == -1


def test_records_are_matched_by_slot_and_id_not_list_position(pair):
    root, packet, _, paths, reviews = pair
    for index, review in enumerate(reviews):
        complete_record(review)
        review["reviewer_id"] = f"synthetic-{index}"
        save(paths[index], review)
    report = compare_reviews(root, packet, list(reversed(paths)), require_complete=True)
    assert report["provisional"] is False
    assert report["controls"]["raw_agreement"] == 1
    assert report["properties"]["jointly_reviewed"] == 1
    assert report["reviews"]["A"]["sha256"] == sha(paths[0])


@pytest.mark.parametrize("change", ["packet", "scope", "same_id", "same_slot", "status"])
def test_invalid_or_nonindependent_record_pairs_are_rejected(pair, change):
    root, packet, _, paths, reviews = pair
    if change == "packet":
        reviews[1]["packet_sha256"] = "0" * 64
    elif change == "scope":
        reviews[1]["unit_findings"][0]["property_assessments"] = {}
    elif change == "same_id":
        for review in reviews:
            review["reviewer_id"] = "synthetic-person"
    elif change == "same_slot":
        reviews[1]["reviewer_slot"] = "A"
    else:
        reviews[1]["overall_assessment"] = "adequate"
    for path, review in zip(paths, reviews, strict=True):
        save(path, review)
    with pytest.raises(ValueError):
        compare_reviews(root, packet, paths)


def test_complete_flag_does_not_promote_pending_records(pair):
    root, packet, _, paths, _ = pair
    with pytest.raises(ValueError, match="completed"):
        compare_reviews(root, packet, paths, require_complete=True)


def test_cli_requires_exactly_two_reviews_and_emits_no_success_on_failure(pair, capsys):
    root, packet, _, paths, _ = pair
    with pytest.raises(SystemExit) as error:
        main(["--root", str(root), "--packet", str(packet), "--review", str(paths[0])])
    assert error.value.code == 2
    output = capsys.readouterr()
    assert output.out == ""
    assert "exactly two" in output.err


def test_cli_success_is_json_and_rejects_changed_pinned_inputs(pair, capsys):
    root, packet, _, paths, _ = pair
    args = ["--root", str(root), "--packet", str(packet)]
    for path in paths:
        args.extend(["--review", str(path)])
    assert main(args) == 0
    assert json.loads(capsys.readouterr().out)["record_kind"] == "subnet_review_comparison"
    (root / "input.txt").write_text("changed", encoding="utf-8")
    with pytest.raises(SystemExit) as error:
        main(args)
    assert error.value.code == 2
    assert "hash mismatch" in capsys.readouterr().err
