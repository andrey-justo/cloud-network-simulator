"""Offline source-level intent-policy assessment, distinct from Terraform plans."""

from __future__ import annotations

import argparse
import json
import logging
import re
import subprocess
from datetime import UTC, datetime
from importlib.metadata import version
from pathlib import Path
from typing import Any

from network_simulation.intent_corpus import prepare_corpus, summarize_results
from network_simulation.intent_evaluation import (
    evaluate_policy,
    json_object,
    load_policy,
)
from network_simulation.robustness import digest
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json

logger = logging.getLogger(__name__)
KIND = "terraform_hcl_source"
UNKNOWN = object()
ALIAS = re.compile(r"\$\{((?:var|local)\.[A-Za-z_][A-Za-z0-9_-]*(?:\.[A-Za-z_][A-Za-z0-9_-]*)*)\}")
VPC_REFERENCE = re.compile(r"\$\{(aws_vpc\.[A-Za-z_][A-Za-z0-9_-]*)\.id\}")
SCOPE = (
    "Offline source-level component/property intent checks under declared input defaults. "
    "Not Terraform plans, whole-requirement conformance, operational behavior, or general security assurance."
)
LIMITATIONS = [
    "This source-input extension is not the published IaC-Eval plan-based benchmark.",
    "Only root resource declarations and known literal/default/direct-local values are assessed.",
    "Functions, templates, arithmetic, indexing, dynamic blocks, modules, and cloud lookups are not evaluated.",
    "No provider defaults are inferred. Input defaults are an explicit assumption, not supplied runtime values.",
    "Unknown count/for_each declarations cannot establish presence or a universal property.",
    "Direct VPC references establish only declared singleton relationships, not cloud IDs or live attachment.",
    "No Terraform invocation, provider initialization, cloud API access, code generation, or deployment.",
    "Native-validation outcomes remain a separate endpoint; source observations do not override failures.",
    "Deployment, reachability, failover, and effective isolation are future operational work.",
]


def source_evidence(text: str) -> dict[str, Any]:
    try:
        import hcl2
        from hcl2.parser import Hcl2
        from hcl2.transformer import DictTransformer
        from lark.exceptions import LarkError
    except ImportError as error:
        raise ValueError("Install the intent extra to parse HCL source.") from error
    class Attribute(dict[str, Any]):
        """Distinguish attributes from nested blocks before list wrapping."""

    class SourceTransformer(DictTransformer):
        def attribute(self, args: list[Any]) -> Attribute:
            return Attribute(super().attribute(args))

        def body(self, args: list[Any]) -> dict[str, Any]:
            result: dict[str, Any] = {}
            for entry in self.strip_new_line_tokens(args):
                for key, value in entry.items():
                    if isinstance(entry, Attribute):
                        if key in result:
                            raise ValueError(f"Duplicate HCL attribute: {key}")
                        result[key] = value
                    else:
                        if key in result and not isinstance(result[key], list):
                            raise ValueError(f"HCL attribute/block collision: {key}")
                        result.setdefault(key, []).append(value)
            return result

    try:
        # Keep the parser's quote validation; its default transformer loses the
        # attribute-list versus block-list distinction needed for source facts.
        hcl2.loads(text)
        document = SourceTransformer().transform(Hcl2.lark_parser.parse(text + "\n"))
    except (ValueError, LarkError) as error:
        raise ValueError(f"HCL source could not be parsed: {error}") from error
    bindings = {}
    for block in document.get("variable", []):
        for name, value in block.items():
            if "default" in value:
                bindings[f"var.{name}"] = value["default"]
    for block in document.get("locals", []):
        bindings.update({f"local.{name}": value for name, value in block.items() if not name.startswith("__")})
    unknowns: list[dict[str, str]] = []
    aliases_used: set[str] = set()

    def expand(value: Any, seen: tuple[str, ...] = ()) -> Any:
        if not isinstance(value, str) or (match := ALIAS.fullmatch(value)) is None:
            return value
        parts = match[1].split(".")
        key = ".".join(parts[:2])
        if key in seen or key not in bindings:
            return UNKNOWN
        aliases_used.add(key)
        result = expand(bindings[key], (*seen, key))
        for part in parts[2:]:
            if not isinstance(result, dict) or part not in result:
                return UNKNOWN
            result = expand(result[part], (*seen, key))
        return result

    def constant(value: Any, path: str, seen: tuple[str, ...] = ()) -> Any:
        expanded = expand(value, seen)
        if isinstance(value, str) and (match := ALIAS.fullmatch(value)):
            seen = (*seen, ".".join(match[1].split(".")[:2]))
        if expanded is UNKNOWN or (
            isinstance(expanded, str) and ("${" in expanded or "%{" in expanded)
        ):
            unknowns.append({"path": path, "reason": "Unresolved expression, missing input, or cyclic alias."})
            return UNKNOWN
        if isinstance(expanded, dict):
            if any("${" in key or "%{" in key for key in expanded):
                unknowns.append({"path": path, "reason": "Expression-dependent object keys."})
                return UNKNOWN
            result = {}
            for key, item in expanded.items():
                if key in {"__start_line__", "__end_line__"}:
                    continue
                if key == "dynamic":
                    unknowns.append({"path": f"{path}.dynamic", "reason": "Dynamic blocks are not expanded."})
                    continue
                resolved = constant(item, f"{path}.{key}", seen)
                if resolved is not UNKNOWN:
                    result[key] = resolved
            return result
        if isinstance(expanded, list):
            result = [constant(item, f"{path}[{index}]", seen) for index, item in enumerate(expanded)]
            return UNKNOWN if any(item is UNKNOWN for item in result) else result
        return expanded

    declarations = []
    addresses = set()
    for block in document.get("resource", []):
        for kind, named in block.items():
            for name, body in named.items():
                address = f"{kind}.{name}"
                if address in addresses:
                    raise ValueError(f"Duplicate resource declaration: {address}")
                addresses.add(address)
                activation, minimum = "always", 1
                if "count" in body and "for_each" in body:
                    raise ValueError(f"Both count and for_each declared on {address}.")
                if "count" in body:
                    count = constant(body["count"], f"{address}.count")
                    if type(count) is int and count >= 0:
                        minimum = count
                        activation = "always" if count else "disabled"
                    else:
                        activation, minimum = "unknown", 0
                        unknowns.append({"path": f"{address}.count", "reason": "Resource multiplicity is not a known nonnegative integer."})
                elif "for_each" in body:
                    each = expand(body["for_each"])
                    if isinstance(each, dict) and all("${" not in key and "%{" not in key for key in each):
                        minimum = len(each)
                        activation = "always" if each else "disabled"
                    else:
                        activation, minimum = "unknown", 0
                        unknowns.append({"path": f"{address}.for_each", "reason": "Resource instance keys are not a literal/default-resolved map."})
                values = constant(
                    {key: value for key, value in body.items() if key not in {"count", "for_each", "lifecycle", "depends_on", "provisioner", "connection"}},
                    address,
                )
                references = {}
                vpc_id = expand(body.get("vpc_id"))
                if isinstance(vpc_id, str) and (match := VPC_REFERENCE.fullmatch(vpc_id)):
                    references["vpc_id"] = match[1]
                declarations.append({
                    "address": address, "type": kind, "values": values,
                    "references": references, "activation": activation, "minimum_instances": minimum,
                    "addressable_singleton": "count" not in body and "for_each" not in body,
                })
    return {
        "schema_version": 1, "evidence_kind": KIND,
        "declarations": declarations, "unknowns": unknowns,
        "data_sources": [
            {"type": kind, "name": name, "evaluated": False}
            for block in document.get("data", []) for kind, named in block.items() for name in named
        ],
        "modules_not_expanded": [name for block in document.get("module", []) for name in block],
        "assumptions": {
            "input_values": "Declared defaults only; missing inputs remain unknown.",
            "aliases_used": sorted(aliases_used),
            "provider_defaults": "Not inferred.",
            "functions_and_templates": "Not evaluated.",
        },
        "parser": {"distribution": "bc-python-hcl2", "version": version("bc-python-hcl2")},
    }


def evaluate_source(
    case: dict[str, Any], directory: Path, opa: str, *, allow_draft: bool,
) -> dict[str, Any]:
    if case["context"]["target"] != "aws-terraform":
        raise ValueError("Only saved AWS/Terraform cases are supported.")
    source = Path(case["source"])
    text = source.read_text(encoding="utf-8")
    if digest(text) != case["source_sha256"] or digest(case["requirements"]) != case["requirements_sha256"]:
        raise ValueError("Source or frozen requirements changed.")
    manifest_path = Path(case["policy_manifest"])
    manifest, policy = load_policy(case, manifest_path, allow_draft)
    if manifest.get("evidence_kind") != KIND:
        raise ValueError("Source evaluation requires an explicitly source-bound policy manifest.")
    evidence = source_evidence(text)
    evidence["identity"] = {
        "case_id": case["case_id"], "source_sha256": case["source_sha256"],
        "source_file_sha256": file_digest(source), "requirements_sha256": case["requirements_sha256"],
        "specification_sha256": case["specification_sha256"], "context": case["context"],
    }
    input_path = directory / "source.json"
    if directory.exists():
        raise ValueError("Choose a new source-evaluation case directory.")
    directory.mkdir()
    atomic_json(input_path, evidence)
    opa_version, raw, checks = evaluate_policy(manifest, policy, input_path, opa)
    result = {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "case_id": case["case_id"], "evidence_kind": KIND, "scope": SCOPE,
        "preliminary": True, "policy_review": manifest["review"], "opa": opa_version,
        "checks": checks, "declared_checks": manifest["checks"],
        "overall_requirement_conformance": "not_established_partial_coverage",
        "uncovered_obligations": manifest["uncovered_obligations"],
        "unknown_count": len(evidence["unknowns"]), "data_sources_not_evaluated": evidence["data_sources"],
        "evidence": {
            **evidence["identity"], "source_evidence_sha256": file_digest(input_path),
            "policy_manifest_sha256": file_digest(manifest_path), "policy_sha256": file_digest(policy),
        },
        "limitations": LIMITATIONS, "raw_opa": raw,
    }
    atomic_json(directory / "evaluation.json", result)
    if digest(source.read_text(encoding="utf-8")) != case["source_sha256"]:
        raise ValueError("Source changed during offline evaluation.")
    return {
        "case_id": case["case_id"], "scenario_id": case["scenario_id"],
        "status": "evaluated_source_preliminary", "checks": checks,
        "evaluation": str(directory / "evaluation.json"), "source_evidence": str(input_path),
        "unknown_count": len(evidence["unknowns"]),
    }


def evaluate_source_corpus(
    packet: dict[str, Any], directory: Path, opa: str, *, allow_draft: bool,
) -> dict[str, Any]:
    if packet.get("evidence_kind") != KIND:
        raise ValueError("Expected a source-level intent packet.")
    if directory.exists():
        raise ValueError("Choose a new offline results directory.")
    cases = packet["cases"]
    if len({case["case_id"] for case in cases}) != len(cases):
        raise ValueError("Duplicate source cases.")
    if any(re.fullmatch(r"[a-f0-9]{64}", case["case_id"]) is None for case in cases):
        raise ValueError("Invalid source case ID.")
    directory.mkdir(parents=True)
    results = {}
    for case in cases:
        try:
            record = evaluate_source(case, directory / case["case_id"], opa, allow_draft=allow_draft)
        except (OSError, ValueError, TypeError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
            logger.error("Source intent evaluation failed for %s: %s", case["case_id"], error)
            record = {"case_id": case["case_id"], "scenario_id": case["scenario_id"],
                      "status": "source_evaluation_error", "error": str(error)}
        results[case["case_id"]] = record
        atomic_json(directory / "progress.json", {"processed": len(results), "expected": len(cases), "last": record})
    return summarize_results(
        packet, results, directory, allow_draft=allow_draft, scope=SCOPE,
        inputs={"evidence_kind": KIND}, limitations=LIMITATIONS,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packet", type=Path, required=True)
    parser.add_argument("--opa", type=Path, required=True)
    parser.add_argument("--output-directory", type=Path, required=True)
    parser.add_argument("--allow-draft", action="store_true")
    args = parser.parse_args(argv)
    try:
        base = json_object(args.packet)
        output = args.output_directory.resolve()
        if output.exists() or any(output.is_relative_to(Path(source["run"]).resolve()) for source in base["source_runs"]):
            raise ValueError("Choose a new output directory outside source runs.")
        if not args.opa.is_file():
            raise ValueError("A local OPA executable is required.")
        library = Path(__file__).resolve().parents[2] / "policies" / "aws" / "intent-components.rego"
        prepare_corpus(base, output / "policy-snapshot", library, evidence_kind=KIND)
        packet = json_object(output / "policy-snapshot" / "packet.json")
        report = evaluate_source_corpus(packet, output / "evaluation", str(args.opa.resolve()), allow_draft=args.allow_draft)
        print(json.dumps({key: report[key] for key in ("unique_case_statuses", "workflow_statuses", "unique_check_outcomes")}))
        return 2 if report["unique_case_statuses"].get("source_evaluation_error", 0) else 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Offline intent evaluation failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
