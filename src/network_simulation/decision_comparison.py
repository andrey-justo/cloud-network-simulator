"""Compare supplied decision records offline; never execute evaluators or approve semantics."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path, PureWindowsPath
from typing import Any

from .review_validation import _relative_file, _text

UPSTREAM_REVISION = "b75a90b32a9733b17b12cf82535121793cb228e5"
SIDES = ("upstream", "local")
EVIDENCE_KINDS = ("synthetic_control", "study")
STATUSES = ("boolean", "undefined", "error", "excluded")
OUTCOMES = (
    "true_agreement", "false_agreement", "disagreement",
    "undefined", "execution_error", "excluded",
)
INPUTS = ("source", "requirements", "spec", "config", "plan", "policy")
TOOLS = ("opa", "upstream_adapter", "local_adapter")
REGO_KEYWORDS = {
    "as", "contains", "default", "else", "every", "false", "if", "import",
    "in", "not", "null", "package", "some", "true", "with",
}


def _shape(value: Any, keys: set[str], label: str) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != keys:
        raise ValueError(f"{label} must be an object with exactly {sorted(keys)}.")
    return value


def _choice(value: Any, choices: tuple[str, ...], label: str) -> str:
    if not isinstance(value, str) or value not in choices:
        raise ValueError(f"{label} must be one of {choices}.")
    return value


def _unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _invalid_constant(value: str) -> None:
    raise ValueError(f"Non-JSON numeric constant: {value}")


def _load(data: bytes) -> Any:
    return json.loads(
        data.decode("utf-8"), object_pairs_hook=_unique_object,
        parse_constant=_invalid_constant,
    )


def _header(row: dict[str, Any], kind: str) -> None:
    if type(row["schema_version"]) is not int or row["schema_version"] != 1:
        raise ValueError("schema_version must be integer 1.")
    if row["record_kind"] != kind:
        raise ValueError(f"record_kind must be {kind}.")


def _file(root: Path, reference: Any, label: str, *, tool: bool = False) -> bytes:
    keys = {"path", "sha256"} | ({"version"} if tool else set())
    row = _shape(reference, keys, label)
    if tool:
        _text(row["version"], f"{label}.version")
    digest = row["sha256"]
    if not isinstance(digest, str) or re.fullmatch(r"[a-f0-9]{64}", digest) is None:
        raise ValueError(f"{label}.sha256 must be a lowercase SHA-256 digest.")
    text = _text(row["path"], f"{label}.path")
    if ".." in PureWindowsPath(text).parts or ":" in text:
        raise ValueError(f"{label}.path must be a contained repository-relative path.")
    path = _relative_file(root, text)
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"{label} SHA-256 mismatch: {text}")
    return data


def _binding(root: Path, value: Any) -> dict[str, Any]:
    row = _shape(value, {
        "evidence_kind", "upstream_revision", "rego_version", "query", "inputs", "tools",
    }, "binding")
    _choice(row["evidence_kind"], EVIDENCE_KINDS, "evidence_kind")
    if row["upstream_revision"] != UPSTREAM_REVISION:
        raise ValueError(f"upstream_revision must be {UPSTREAM_REVISION}.")
    _choice(row["rego_version"], ("v0", "v1"), "rego_version")
    query = _text(row["query"], "query")
    if (
        re.fullmatch(r"data(?:\.[A-Za-z_][A-Za-z0-9_]*)+", query) is None
        or any(part in REGO_KEYWORDS or part == "_" for part in query.split(".")[1:])
    ):
        raise ValueError("query must name a data document, e.g. data.synthetic.allow.")
    inputs = _shape(row["inputs"], set(INPUTS), "binding.inputs")
    tools = _shape(row["tools"], set(TOOLS), "binding.tools")
    for name in INPUTS:
        _file(root, inputs[name], f"inputs.{name}")
    for name in TOOLS:
        _file(root, tools[name], f"tools.{name}", tool=True)
    return row


def _identities(value: Any, label: str) -> list[str]:
    if not isinstance(value, list) or not value:
        raise ValueError(f"{label} must be a nonempty list.")
    result = [_text(item, label) for item in value]
    if len(set(result)) != len(result):
        raise ValueError(f"Duplicate {label} identity.")
    return result


def _record(
    root: Path, reference: Any, task_id: str, side: str,
    binding: dict[str, Any], unit_ids: list[str],
) -> dict[str, dict[str, Any]]:
    row = _shape(_load(_file(root, reference, f"records.{side}")), {
        "schema_version", "record_kind", "task_id", "side", "binding", "units",
    }, f"{side} record")
    _header(row, "decision_stage_record")
    if row["task_id"] != task_id or row["side"] != side:
        raise ValueError(f"{side} record task/side mismatch.")
    # The binding was checked against local bytes, not merely the other record.
    if row["binding"] != binding:
        raise ValueError(f"{side} record provenance binding mismatch.")
    if not isinstance(row["units"], list):
        raise TypeError(f"{side} record units must be a list.")
    units = {}
    for value in row["units"]:
        if not isinstance(value, dict):
            raise TypeError("Unit must be an object.")
        status = _choice(value.get("status"), STATUSES, "unit status")
        unit = _shape(value, {
            "unit_id", "status", "requirement_findings",
            "decision" if status == "boolean" else "reason",
        }, "unit")
        identifier = _text(unit["unit_id"], "unit_id")
        if identifier in units:
            raise ValueError(f"Duplicate record unit identity: {identifier}")
        if status == "boolean":
            if type(unit["decision"]) is not bool:
                raise ValueError("decision must be a strict Boolean, not an integer.")
        else:
            _text(unit["reason"], f"{status}.reason")
        findings = unit["requirement_findings"]
        if not isinstance(findings, dict):
            raise TypeError("requirement_findings must be an object.")
        for key, finding in findings.items():
            _text(key, "requirement ID")
            _text(finding, "requirement finding")
        units[identifier] = unit
    if set(units) != set(unit_ids):
        raise ValueError(f"{side} record must contain exactly the task's unit identities.")
    return units


def _group() -> dict[str, Any]:
    return {
        "units": 0, "counts": dict.fromkeys(OUTCOMES, 0),
        "side_status_counts": {side: dict.fromkeys(STATUSES, 0) for side in SIDES},
        "jointly_successful_boolean": 0, "agreement": None,
    }


def compare_decisions(root: Path, manifest_path: Path) -> dict[str, Any]:
    """Verify local evidence bytes and compare supplied decisions, without running them."""
    root = root.resolve()
    manifest_path = manifest_path.resolve()
    if not root.is_dir() or not manifest_path.is_relative_to(root) or not manifest_path.is_file():
        raise ValueError("Manifest must be a file inside the repository root.")
    manifest_bytes = manifest_path.read_bytes()
    manifest = _shape(_load(manifest_bytes), {
        "schema_version", "record_kind", "tasks",
    }, "manifest")
    _header(manifest, "offline_decision_comparison")
    tasks = manifest["tasks"]
    if not isinstance(tasks, list) or not tasks:
        raise ValueError("tasks must be a nonempty list.")
    task_ids: set[str] = set()
    all_units: set[str] = set()
    groups = {kind: _group() for kind in EVIDENCE_KINDS}
    comparisons = []
    for value in tasks:
        task = _shape(value, {"task_id", "unit_ids", "binding", "records"}, "task")
        task_id = _text(task["task_id"], "task_id")
        if task_id in task_ids:
            raise ValueError(f"Duplicate task identity: {task_id}")
        task_ids.add(task_id)
        unit_ids = _identities(task["unit_ids"], "unit_ids")
        if all_units.intersection(unit_ids):
            raise ValueError("Duplicate manifest unit identity across tasks.")
        all_units.update(unit_ids)
        binding = _binding(root, task["binding"])
        references = _shape(task["records"], set(SIDES), "task.records")
        records = {
            side: _record(root, references[side], task_id, side, binding, unit_ids)
            for side in SIDES
        }
        kind = binding["evidence_kind"]
        group = groups[kind]
        for identifier in unit_ids:
            upstream, local = (records[side][identifier] for side in SIDES)
            for side, unit in zip(SIDES, (upstream, local)):
                group["side_status_counts"][side][unit["status"]] += 1
            if upstream["status"] == local["status"] == "boolean":
                group["jointly_successful_boolean"] += 1
                if upstream["decision"] != local["decision"]:
                    outcomes = ["disagreement"]
                else:
                    outcomes = ["true_agreement" if upstream["decision"] else "false_agreement"]
            else:
                statuses = {upstream["status"], local["status"]}
                outcomes = [
                    outcome for status, outcome in (
                        ("undefined", "undefined"), ("error", "execution_error"),
                        ("excluded", "excluded"),
                    ) if status in statuses
                ]
            group["units"] += 1
            for outcome in outcomes:
                group["counts"][outcome] += 1
            comparisons.append({
                "task_id": task_id, "unit_id": identifier, "evidence_kind": kind,
                "outcomes": outcomes, "upstream": upstream, "local": local,
            })
    for group in groups.values():
        denominator = group["jointly_successful_boolean"]
        if denominator:
            counts = group["counts"]
            group["agreement"] = (
                counts["true_agreement"] + counts["false_agreement"]
            ) / denominator
    return {
        "schema_version": 1, "record_kind": "offline_decision_comparison_report",
        "manifest_sha256": hashlib.sha256(manifest_bytes).hexdigest(),
        "validation": "passed", "groups": groups, "units": comparisons,
        "scope": (
            "Supplied records only; not semantic approval, verified execution, or a benchmark "
            "agreement claim. Synthetic controls are never pooled into study evidence."
        ),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True, help="Root for contained input paths.")
    parser.add_argument("--manifest", type=Path, required=True, help="Version-1 comparison manifest.")
    args = parser.parse_args(argv)
    try:
        result = compare_decisions(args.root, args.manifest)
    except (OSError, ValueError, TypeError, KeyError, RecursionError) as error:
        parser.exit(2, f"Decision comparison validation failed: {error}\n")
    print(json.dumps(result, allow_nan=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
