"""Validate and diff frozen obligation registers without modifying inputs."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

FIELDS = {
    "objective": "objective",
    "required_components": "component",
    "acceptance_criteria": "acceptance_criteria",
    "connectivity_requirements": "connectivity_requirements",
    "security_requirements": "security_requirements",
    "architectural_requirements": "architectural_requirements",
}
EVIDENCE = {
    "static", "relationship", "resolved_values", "behavioral",
    "expert_review", "overlapping_objective",
}
NOTICE = "Check links are structural references, not reviewed semantic coverage or satisfaction."


def _fail(message: str) -> None:
    raise ValueError(message)


def _object(value: Any, required: set[str], label: str, optional: set[str] = frozenset()) -> dict:
    if not isinstance(value, dict) or not required <= value.keys() or value.keys() - required - optional:
        _fail(f"{label}: expected object keys {sorted(required)}; optional {sorted(optional)}")
    return value


def _text(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        _fail(f"{label}: expected nonempty string")
    return value


def _hash(value: Any, label: str) -> str:
    if not isinstance(value, str) or re.fullmatch(r"[0-9a-f]{64}", value) is None:
        _fail(f"{label}: expected lowercase SHA256")
    return value


def _list(value: Any, label: str, *, nonempty: bool = False) -> list:
    if not isinstance(value, list) or (nonempty and not value):
        _fail(f"{label}: expected {'nonempty ' if nonempty else ''}list")
    return value


def _version(value: Any) -> None:
    if type(value) is not int or value != 1:
        _fail("schema_version: expected integer 1")


def _binding(row: dict) -> tuple[str, str]:
    return (_text(row["scenario_id"], "scenario_id"), _text(row["target"], "target"))


def _counts(actual: Any, expected: dict, label: str) -> None:
    if not isinstance(actual, dict):
        _fail(f"{label}: expected count object")
    for key, value in actual.items():
        if key not in expected or type(value) is not int or value < 0:
            _fail(f"{label}.{key}: invalid count")
    # Counter serialization omits some zero-valued categories in exporter output.
    if any(actual.get(key, 0) != value for key, value in expected.items()):
        _fail(f"{label}: inconsistent counts; expected {dict(expected)}")


def _register(register: Any) -> tuple[dict, dict]:
    _object(register, {
        "schema_version", "scope", "classification_revision", "bindings", "totals",
        "by_target", "by_field", "unlinked_by_primary_evidence",
    }, "register")
    _version(register["schema_version"])
    _text(register["scope"], "scope")
    _hash(register["classification_revision"], "classification_revision")
    bindings, entries = {}, {}
    by_target, by_field = defaultdict(Counter), defaultdict(Counter)
    gaps = Counter()
    for binding in _list(register["bindings"], "bindings", nonempty=True):
        _object(binding, {
            "scenario_id", "target", "review_status", "manifest_sha256",
            "policy_sha256", "obligations",
        }, "binding")
        key = _binding(binding)
        if key in bindings:
            _fail(f"duplicate binding: {key}")
        bindings[key] = binding
        _text(binding["review_status"], "review_status")
        for name in ("manifest_sha256", "policy_sha256"):
            _hash(binding[name], name)
        by_target[key[1]]["bindings"] += 1
        ids, links = set(), set()
        for row in _list(binding["obligations"], "obligations", nonempty=True):
            _object(row, {"id", "field", "requirement", "check_ids", "primary_evidence"},
                    "obligation", {"index"})
            identifier = _text(row["id"], "id")
            field = _text(row["field"], "field")
            if field not in FIELDS:
                _fail(f"unknown obligation field: {field}")
            match = re.fullmatch(re.escape(FIELDS[field]) + r"-([1-9][0-9]*)", identifier)
            if (field == "objective" and identifier != "objective") or (
                field != "objective" and match is None
            ):
                _fail(f"obligation id does not match field: {identifier}/{field}")
            if "index" in row and (
                type(row["index"]) is not int or match is None
                or row["index"] != int(match[1])
            ):
                _fail("index must be the positive integer encoded in the obligation id")
            if identifier in ids:
                _fail(f"duplicate obligation id: {key}/{identifier}")
            ids.add(identifier)
            _text(row["requirement"], "requirement")
            evidence = _text(row["primary_evidence"], "primary_evidence")
            if evidence not in EVIDENCE:
                _fail(f"unknown primary evidence: {evidence}")
            checks = _list(row["check_ids"], "check_ids")
            for check in checks:
                _text(check, "check id")
                if check in links:
                    _fail(f"duplicate check link: {key}/{check}")
                links.add(check)
            entries[(*key, field, identifier)] = row
            if not checks:
                gaps[evidence] += 1
            for counter in (by_target[key[1]], by_field[field]):
                counter["entries"] += 1
                counter["checks"] += len(checks)
                counter["linked" if checks else "unlinked"] += 1
        if "objective" not in ids:
            _fail(f"binding missing objective: {key}")
    for name, expected in (("by_target", by_target), ("by_field", by_field)):
        actual = register[name]
        if not isinstance(actual, dict) or actual.keys() != expected.keys():
            _fail(f"{name}: inconsistent groups")
        for key, counts in expected.items():
            _counts(actual[key], counts, f"{name}.{key}")
    _counts(register["totals"], sum(by_target.values(), Counter()), "totals")
    _counts(register["unlinked_by_primary_evidence"], gaps, "unlinked_by_primary_evidence")
    return bindings, entries


def validate_register(register: Any, catalog: Any) -> dict:
    """Validate schema, summaries and exact catalog references; never confer approval."""
    bindings, entries = _register(register)
    _object(catalog, {"schema_version", "bindings"}, "catalog")
    _version(catalog["schema_version"])
    seen = set()
    for row in _list(catalog["bindings"], "catalog.bindings", nonempty=True):
        _object(row, {"scenario_id", "target", "manifest_sha256", "policy_sha256", "checks"},
                "catalog binding")
        key = _binding(row)
        if key in seen or key not in bindings:
            _fail(f"duplicate or unknown catalog binding: {key}")
        seen.add(key)
        binding = bindings[key]
        for name in ("manifest_sha256", "policy_sha256"):
            if _hash(row[name], f"catalog.{name}") != binding[name]:
                _fail(f"catalog {name} mismatch: {key}")
        checks = {}
        for check in _list(row["checks"], "catalog.checks"):
            _object(check, {"id", "requirement_quote"}, "catalog check")
            identifier = _text(check["id"], "catalog check id")
            if identifier in checks:
                _fail(f"duplicate catalog check: {key}/{identifier}")
            checks[identifier] = _text(check["requirement_quote"], "requirement_quote")
        linked = set()
        for obligation in binding["obligations"]:
            for identifier in obligation["check_ids"]:
                if identifier not in checks:
                    _fail(f"link to missing check: {key}/{identifier}")
                if checks[identifier] != obligation["requirement"]:
                    _fail(f"check requirement quote mismatch: {key}/{identifier}")
                linked.add(identifier)
        if linked != checks.keys():
            _fail(f"catalog checks missing from register: {key}")
    if seen != bindings.keys():
        _fail("catalog must contain exactly the register bindings")
    return {"bindings": len(bindings), "entries": len(entries), "notice": NOTICE}


def diff_registers(old: Any, new: Any) -> dict:
    """Compare exact strings and stable (scenario, target, field, id) identities."""
    old_bindings, before = _register(old)
    new_bindings, after = _register(new)

    def changes(left: dict, right: dict, field: str, *, unordered: bool = False) -> list:
        result = []
        for key in sorted(left.keys() & right.keys()):
            a, b = left[key][field], right[key][field]
            different = set(a) != set(b) if unordered else a != b
            if different:
                result.append({"identity": list(key), "old": a, "new": b})
        return result

    added, removed = sorted(after.keys() - before.keys()), sorted(before.keys() - after.keys())
    quotes = changes(before, after, "requirement")
    return {
        "schema_version": 1,
        "preserved": not (added or removed or quotes),
        "denominator": {"old": len(before), "new": len(after)},
        "additions": [{"identity": list(key), "obligation": after[key]} for key in added],
        "removals": [{"identity": list(key), "obligation": before[key]} for key in removed],
        "quote_changes": quotes,
        "check_link_changes": changes(before, after, "check_ids", unordered=True),
        "classification_changes": changes(before, after, "primary_evidence"),
        "classification_revision_change": (
            None if old["classification_revision"] == new["classification_revision"] else
            {"old": old["classification_revision"], "new": new["classification_revision"]}
        ),
        "review_status_changes": changes(old_bindings, new_bindings, "review_status"),
        "policy_revision_changes": changes(old_bindings, new_bindings, "policy_sha256"),
        "manifest_revision_changes": changes(old_bindings, new_bindings, "manifest_sha256"),
        "notice": NOTICE,
    }


def _pairs(pairs: list) -> dict:
    result = {}
    for key, value in pairs:
        if key in result:
            _fail(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def _load(path: Path, expected_hash: str | None = None) -> Any:
    raw = path.read_bytes()
    if expected_hash is not None:
        _hash(expected_hash, "catalog pin")
        if hashlib.sha256(raw).hexdigest() != expected_hash:
            _fail(f"catalog SHA256 mismatch: {path}")
    return json.loads(raw.decode("utf-8"), object_pairs_hook=_pairs,
                      parse_constant=lambda value: _fail(f"invalid JSON constant: {value}"))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, required=True, help="Trusted frozen register JSON.")
    parser.add_argument("--register", type=Path, required=True, help="Candidate register JSON.")
    for prefix in ("baseline-catalog", "catalog"):
        parser.add_argument(f"--{prefix}", type=Path, required=True)
        parser.add_argument(f"--{prefix}-sha256", required=True, help="Independent pin of catalog bytes.")
    args = parser.parse_args(argv)
    try:
        old, new = _load(args.baseline), _load(args.register)
        validate_register(old, _load(args.baseline_catalog, args.baseline_catalog_sha256))
        validate_register(new, _load(args.catalog, args.catalog_sha256))
        report = diff_registers(old, new)
    except (OSError, UnicodeError, ValueError, TypeError, RecursionError) as error:
        print(f"obligation validation error: {error}", file=sys.stderr)
        return 2
    print(json.dumps(report, ensure_ascii=True, indent=2, sort_keys=True))
    return 0 if report["preserved"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
