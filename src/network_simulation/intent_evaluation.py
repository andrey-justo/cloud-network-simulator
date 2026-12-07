"""Prepare saved harness outputs and evaluate supplied Terraform plans with OPA.

An IaC-Eval-based adaptation, not a reproduction of its published benchmark.
Never generates code, invokes Terraform, authenticates, or deploys resources.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from network_simulation.robustness import digest
from network_simulation.study_state import atomic_json, evidence_path, read_checkpoint
from network_simulation.validation.environment import isolated_environment

UPSTREAM = {
    "repository": "https://github.com/autoiac-project/iac-eval",
    "revision": "b75a90b32a9733b17b12cf82535121793cb228e5",
    "method": "Terraform plan JSON evaluated against task-specific OPA/Rego intent policies.",
    "adaptation": "Saved outputs only, explicit policy coverage and approval, three-state checks, no generation or planning.",
}
LABELS = {"supported", "contradicted", "indeterminate"}


def file_digest(path: Path) -> str:
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def json_object(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise TypeError(f"Expected a JSON object: {path}")
    return value


def prepare(runs: list[Path], policies: Path) -> dict[str, Any]:
    cases: dict[str, dict[str, Any]] = {}
    records = []
    sources = []
    resolved = [run.resolve() for run in runs]
    if len(set(resolved)) != len(resolved):
        raise ValueError("Source runs must be unique.")
    for run in resolved:
        checkpoint = read_checkpoint(run)
        manifest = checkpoint["manifest"]
        if (
            manifest.get("status") not in {"completed", "completed_with_operational_failures"}
            or not manifest["trials"] or len(manifest["trials"]) != len(manifest["schedule"])
        ):
            raise ValueError("Intent preparation requires completed, fully checkpointed runs.")
        sources.append({
            "run": str(run),
            "checkpoint_sha256": digest(json.dumps(checkpoint, sort_keys=True, ensure_ascii=False)),
        })
        ledger = {call["directory"]: call for call in checkpoint["calls"]}
        if len(ledger) != len(checkpoint["calls"]):
            raise ValueError("Duplicate candidate directories in request ledger.")
        for trial in manifest["trials"]:
            target = trial.get("target", "azure-bicep")
            for arm, condition in trial["conditions"].items():
                record = {
                    "source_run": str(run), "scenario_id": trial["scenario_id"],
                    "target": target, "model": trial["model"], "condition": arm,
                    "repetition": trial["repetition"], "variant_id": trial.get("variant_id", "original"),
                    "case_id": None,
                }
                if target != "aws-terraform":
                    record["status"] = "unsupported_target"
                    records.append(record)
                    continue
                last = condition["candidates"][-1]
                call = ledger.get(last)
                if (
                    call is None or call["model"] != trial["model"]
                    or condition["generation_failed"] != (call["status"] == "generation_failed")
                ):
                    raise ValueError("Final candidate disagrees with request ledger.")
                if condition["generation_failed"]:
                    record["status"] = "generation_failed"
                    records.append(record)
                    continue
                source = (evidence_path(run, manifest, last) / "main.tf").resolve()
                if not source.is_relative_to(run):
                    raise ValueError("Saved source resolves outside the source run.")
                initial = trial["conditions"]["one_shot"]["candidates"][0]
                review = evidence_path(run, manifest, initial).parent / "requirements-review.json"
                if not review.resolve().is_relative_to(run):
                    raise ValueError("Frozen requirements resolve outside the source run.")
                requirements = json_object(review)["requirements"]
                frozen = manifest["scenarios"][trial["scenario_id"]]
                if (
                    digest(source.read_text(encoding="utf-8")) != call.get("template_sha256")
                    or digest(requirements) != trial["requirements_sha256"]
                    or frozen["requirements_sha256"] != trial["requirements_sha256"]
                    or frozen["specification_sha256"] != trial["specification_sha256"]
                ):
                    raise ValueError("Saved source or frozen requirement hash mismatch.")
                context = {
                    "target": target, "terraform_version": manifest["tool_versions"]["terraform"],
                    "provider": "hashicorp/aws",
                    "provider_version": manifest["target_definitions"][target]["version"],
                }
                identity = {
                    "source_sha256": call["template_sha256"],
                    "requirements_sha256": trial["requirements_sha256"],
                    "specification_sha256": trial["specification_sha256"], "context": context,
                }
                case_id = digest(json.dumps(identity, sort_keys=True))
                policy = (policies / trial["scenario_id"] / target / "policy.json").resolve()
                if not policy.is_relative_to(policies.resolve()):
                    raise ValueError("Policy location resolves outside policy root.")
                policy_status = "missing_policy"
                if policy.is_file():
                    policy_status = "policy_requires_validation"
                    review_metadata = json_object(policy).get("review", {})
                    if not isinstance(review_metadata, dict):
                        raise TypeError("Policy review metadata must be an object.")
                    if review_metadata.get("status") != "approved":
                        policy_status = "unapproved_policy"
                cases.setdefault(case_id, {
                    "case_id": case_id, "scenario_id": trial["scenario_id"], **identity,
                    "source": str(source.resolve()), "requirements": requirements,
                    "policy_manifest": str(policy), "policy_status": policy_status,
                    "plan_status": "not_supplied",
                })
                record.update(case_id=case_id, status=policy_status)
                records.append(record)
    return {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "scope": "Preparation only. No intent evaluations, planning, generation, or deployment.",
        "upstream": UPSTREAM, "source_runs": sources,
        "workflow_statuses": dict(Counter(r["status"] for r in records)),
        "workflow_outcomes": len(records), "unique_supported_cases": len(cases),
        "intent_evaluations": 0, "records": records, "cases": list(cases.values()),
    }


def load_policy(case: dict[str, Any], manifest_path: Path, allow_draft: bool) -> tuple[dict[str, Any], Path]:
    manifest = json_object(manifest_path)
    folder = manifest_path.resolve().parent
    policy = (folder / manifest["policy"]).resolve()
    if not policy.is_relative_to(folder) or policy.suffix != ".rego":
        raise ValueError("Policy must be a Rego file inside its manifest directory.")
    if (
        manifest.get("schema_version") != 1
        or manifest.get("scenario_id") != case["scenario_id"]
        or manifest.get("requirements_sha256") != case["requirements_sha256"]
        or manifest.get("specification_sha256") != case["specification_sha256"]
        or manifest.get("context") != case["context"]
        or manifest.get("policy_sha256") != file_digest(policy)
    ):
        raise ValueError("Policy identity, context, or hash does not match the saved case.")
    checks = manifest.get("checks")
    if (
        not isinstance(checks, list) or not checks
        or any(
            not isinstance(check, dict)
            or not isinstance(check.get("id"), str)
            or re.fullmatch(r"[a-z][a-z0-9_]*", check["id"]) is None
            or not isinstance(check.get("requirement_quote"), str)
            or not check["requirement_quote"]
            or check["requirement_quote"] not in case["requirements"]
            for check in checks
        )
        or len({check["id"] for check in checks}) != len(checks)
        or manifest.get("coverage") != "partial"
        or not isinstance(manifest.get("uncovered_obligations"), list)
        or not manifest["uncovered_obligations"]
        or manifest.get("query") != "data.harness_intent.checks"
        or not isinstance(manifest.get("project_checks", False), bool)
        or manifest.get("evidence_kind", "terraform_plan") not in {"terraform_plan", "terraform_hcl_source"}
    ):
        raise ValueError("Policy must declare unique, quoted checks and explicit partial coverage.")
    review = manifest.get("review", {})
    if not isinstance(review, dict):
        raise TypeError("Policy review metadata must be an object.")
    if review.get("status") != "approved":
        if not allow_draft or review.get("status") != "draft":
            raise ValueError("Policy is not independently approved; --allow-draft is for preliminary checks only.")
    else:
        for key in ("reviewer", "reviewed_at", "notes"):
            if not isinstance(review.get(key), str) or not review[key].strip():
                raise ValueError("Approved policy requires reviewer, reviewed_at and notes.")
        datetime.fromisoformat(review["reviewed_at"])
    return manifest, policy


def evaluate(
    case: dict[str, Any], policy_manifest: Path, plan_path: Path, provenance_path: Path,
    *, opa: str, allow_draft: bool = False,
) -> dict[str, Any]:
    if case.get("context", {}).get("target") != "aws-terraform":
        raise ValueError("Only AWS/Terraform cases are supported.")
    if digest(Path(case["source"]).read_text(encoding="utf-8")) != case["source_sha256"]:
        raise ValueError("Saved source changed after preparation.")
    if digest(case["requirements"]) != case["requirements_sha256"]:
        raise ValueError("Prepared requirements changed.")
    manifest, policy = load_policy(case, policy_manifest, allow_draft)
    if manifest.get("evidence_kind", "terraform_plan") != "terraform_plan":
        raise ValueError("A source-level policy cannot be evaluated against a Terraform plan.")
    plan = json_object(plan_path)
    provenance = json_object(provenance_path)
    expected = {
        "schema_version": 1,
        "source_sha256": case["source_sha256"],
        "requirements_sha256": case["requirements_sha256"],
        "context": case["context"], "plan_sha256": file_digest(plan_path),
    }
    if any(provenance.get(key) != value for key, value in expected.items()):
        raise ValueError("Plan provenance does not match saved source, requirements, context, or plan bytes.")
    if (
        not isinstance(provenance.get("command"), list) or not provenance["command"]
        or not isinstance(provenance.get("configuration_files"), dict) or not provenance["configuration_files"]
    ):
        raise ValueError("Plan provenance requires the planning command and configuration-file hashes.")
    if (
        provenance["configuration_files"].get("main.tf") != file_digest(Path(case["source"]))
        or any(
            not isinstance(value, str) or re.fullmatch(r"[a-f0-9]{64}", value) is None
            for value in provenance["configuration_files"].values()
        )
    ):
        raise ValueError("Planning configuration must bind the unchanged main.tf and valid file hashes.")
    if (
        plan.get("terraform_version") != case["context"]["terraform_version"]
        or not isinstance(plan.get("format_version"), str)
        or not plan["format_version"].startswith("1.")
        or not isinstance(plan.get("planned_values"), dict)
        or not isinstance(plan["planned_values"].get("root_module"), dict)
    ):
        raise ValueError("Expected Terraform plan JSON with matching Terraform version and planned root module.")
    version, result, findings = evaluate_policy(manifest, policy, plan_path, opa)
    label = (
        "contradicted" if "contradicted" in findings.values()
        else "indeterminate" if "indeterminate" in findings.values() else "supported"
    )
    return {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "case_id": case["case_id"], "upstream": UPSTREAM, "opa": version,
        "preliminary": True, "policy_review": manifest["review"],
        "scope": "Only the declared policy checks, not whole-requirement, runtime, or security assurance.",
        "checked_obligations_assessment": label,
        "overall_requirement_conformance": "not_established_partial_coverage",
        "checks": findings, "declared_checks": manifest["checks"],
        "uncovered_obligations": manifest["uncovered_obligations"],
        "evidence": {
            **expected, "policy_manifest_sha256": file_digest(policy_manifest),
            "policy_sha256": file_digest(policy), "plan_provenance": provenance,
        },
        "raw_opa": result,
    }


def evaluate_policy(
    manifest: dict[str, Any], policy: Path, input_path: Path, opa: str,
) -> tuple[str, dict[str, Any], dict[str, str]]:
    with tempfile.TemporaryDirectory(prefix="iac-intent-") as directory:
        temporary = Path(directory)
        version = run_command(opa, ["version"], temporary).strip()
        capabilities = run_opa(opa, ["capabilities", "--current"], temporary)
        capabilities["builtins"] = [
            item for item in capabilities["builtins"]
            if item["name"] not in {"http.send", "net.lookup_ip_addr", "opa.runtime"}
        ]
        capabilities["allow_net"] = []
        capabilities_path = temporary / "capabilities.json"
        atomic_json(capabilities_path, capabilities)
        query = manifest["query"]
        if manifest.get("project_checks", False):
            identifiers = json.dumps([check["id"] for check in manifest["checks"]])
            query = f"object.filter({query}, {identifiers})"
        result = run_opa(opa, [
            "eval", "--format=json", "--strict-builtin-errors",
            "--capabilities", str(capabilities_path),
            "--input", str(input_path.resolve()), "--data", str(policy),
            query,
        ], temporary)
    findings = parse_findings(result, [check["id"] for check in manifest["checks"]])
    return version, result, findings


def run_command(opa: str, arguments: list[str], directory: Path) -> str:
    result = subprocess.run(
        [opa, *arguments], cwd=directory, env=isolated_environment(),
        capture_output=True, text=True, timeout=60, check=False,
    )
    if result.returncode:
        raise RuntimeError(f"OPA failed ({result.returncode}): {result.stderr or result.stdout}")
    return result.stdout


def run_opa(opa: str, arguments: list[str], directory: Path) -> dict[str, Any]:
    value = json.loads(run_command(opa, arguments, directory))
    if not isinstance(value, dict):
        raise TypeError("OPA returned a non-object JSON result.")
    return value


def parse_findings(result: dict[str, Any], expected: list[str]) -> dict[str, str]:
    rows = result.get("result")
    if (
        not expected or result.get("errors") or not isinstance(rows, list)
        or len(rows) != 1 or not isinstance(rows[0], dict)
    ):
        raise ValueError("OPA query failed or was undefined; this is not a pass.")
    expressions = rows[0].get("expressions")
    if (
        not isinstance(expressions, list) or len(expressions) != 1
        or not isinstance(expressions[0], dict)
    ):
        raise ValueError("OPA query must produce exactly one check object.")
    findings = expressions[0].get("value")
    if (
        not isinstance(findings, dict) or set(findings) != set(expected)
        or any(not isinstance(value, str) or value not in LABELS for value in findings.values())
    ):
        raise ValueError("OPA returned missing, extra, or invalid check labels.")
    return findings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    prep = commands.add_parser("prepare")
    prep.add_argument("--run", type=Path, action="append", required=True)
    prep.add_argument("--policies", type=Path, default=Path("experiments") / "intent-policies")
    evaluate_parser = commands.add_parser("evaluate")
    evaluate_parser.add_argument("--packet", type=Path, required=True)
    evaluate_parser.add_argument("--case-id", required=True)
    evaluate_parser.add_argument("--policy", type=Path, required=True)
    evaluate_parser.add_argument("--plan", type=Path, required=True)
    evaluate_parser.add_argument("--plan-provenance", type=Path, required=True)
    evaluate_parser.add_argument("--opa", default=shutil.which("opa"))
    evaluate_parser.add_argument("--allow-draft", action="store_true")
    for command in (prep, evaluate_parser):
        command.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(argv)
    try:
        output = args.output.resolve()
        if output.exists():
            raise ValueError("Choose a new report path; existing reports are never overwritten.")
        if args.command == "prepare":
            roots = [run.resolve() for run in args.run]
            if output.is_relative_to(args.policies.resolve()):
                raise ValueError("Report must be outside the policy root.")
            if any(output.is_relative_to(run) for run in roots):
                raise ValueError("Report must be outside source runs.")
            report = prepare(args.run, args.policies)
        else:
            packet = json_object(args.packet)
            if any(output.is_relative_to(Path(source["run"]).resolve()) for source in packet["source_runs"]):
                raise ValueError("Report must be outside source runs.")
            if output in {args.packet.resolve(), args.policy.resolve(), args.plan.resolve(), args.plan_provenance.resolve()}:
                raise ValueError("Report must not overwrite inputs.")
            if not args.opa:
                raise ValueError("OPA is missing. Supply --opa with an installed executable; no tool is downloaded automatically.")
            matches = [case for case in packet["cases"] if case["case_id"] == args.case_id]
            if len(matches) != 1:
                raise ValueError("Select exactly one case from the prepared packet.")
            report = evaluate(
                matches[0], args.policy, args.plan, args.plan_provenance,
                opa=shutil.which(args.opa) or str(Path(args.opa).resolve()), allow_draft=args.allow_draft,
            )
        output.parent.mkdir(parents=True, exist_ok=True)
        atomic_json(output, report)
        print(json.dumps({"report": str(output), "scope": report["scope"]}))
        return 0
    except (OSError, ValueError, TypeError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
        parser.exit(2, f"Intent evaluation failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
