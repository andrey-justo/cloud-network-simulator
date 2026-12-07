"""Separately authorized credential-free plan capture for saved AWS IaC."""

from __future__ import annotations

import argparse
import json
import logging
import re
import shutil
import subprocess
from collections import Counter
from datetime import UTC, datetime
from importlib.metadata import version
from pathlib import Path
from typing import Any

from network_simulation.intent_evaluation import json_object, load_policy
from network_simulation.robustness import digest
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json
from network_simulation.validation.environment import isolated_environment

logger = logging.getLogger(__name__)
RESOURCE_TYPES = {
    "aws_vpc", "aws_subnet", "aws_route_table", "aws_route_table_association",
    "aws_security_group", "aws_default_security_group", "aws_network_acl",
    "aws_vpc_security_group_ingress_rule", "aws_vpc_security_group_egress_rule",
    "aws_internet_gateway", "aws_eip", "aws_nat_gateway", "aws_launch_template",
    "aws_vpn_gateway", "aws_vpn_gateway_attachment", "aws_customer_gateway",
    "aws_vpn_connection", "aws_vpn_connection_route", "aws_route",
    "aws_network_acl_association", "aws_vpn_gateway_route_propagation",
    "aws_route53_zone", "aws_route53_record", "aws_route53_zone_association",
    "aws_vpc_peering_connection", "aws_cloudwatch_log_group", "aws_iam_role",
    "aws_iam_role_policy", "aws_flow_log", "aws_network_acl_rule",
    "aws_dx_private_virtual_interface", "aws_service_discovery_private_dns_namespace",
    "aws_vpc_ipv4_cidr_block_association", "aws_network_interface",
    "aws_ec2_transit_gateway", "aws_ec2_transit_gateway_vpc_attachment",
    "aws_ec2_transit_gateway_route_table", "aws_ec2_transit_gateway_route_table_association",
    "aws_ec2_transit_gateway_route", "aws_main_route_table_association",
    "aws_security_group_rule", "aws_db_subnet_group", "aws_db_instance",
}
FUNCTIONS = {
    "cidrsubnet", "cidrhost", "length", "slice", "min", "range", "can",
    "jsonencode", "try", "regex", "cidrnetmask", "split", "tonumber", "one",
    "merge", "floor", "startswith", "contains", "keys", "alltrue", "toset",
    "setproduct", "upper", "list", "set", "map", "object", "tuple",
}
SCOPE = (
    "Genuine Terraform plans with dummy credentials, no apply and no real account authentication. "
    "Conservative HCL preflight, not OS-level network isolation or full requirement evaluation."
)


def preflight(source: str) -> list[str]:
    try:
        import hcl2
        from lark.exceptions import LarkError
    except ImportError as error:
        raise ValueError("Install the intent extra: python -m pip install -e .[intent]") from error
    try:
        document = hcl2.loads(source)
    except (ValueError, LarkError) as error:
        return [f"HCL could not be parsed: {error}"]
    blockers = []
    for key in document:
        if key not in {"resource", "variable", "locals", "output", "check"}:
            blockers.append(f"Unsupported top-level block {key!r}; data, modules and custom providers are not executed.")
    for resource in document.get("resource", []):
        for kind in resource:
            if kind not in RESOURCE_TYPES:
                blockers.append(f"Resource type {kind!r} is outside the reviewed network-resource allowlist.")

    def inspect(value: Any) -> None:
        if isinstance(value, dict):
            for key, item in value.items():
                if key in {"provisioner", "connection"}:
                    blockers.append(f"Executable connection/provisioner block {key!r} is not permitted.")
                inspect(item)
        elif isinstance(value, list):
            for item in value:
                inspect(item)
        elif isinstance(value, str) and "${" in value:
            for function in re.findall(r"([A-Za-z_][A-Za-z_0-9:]*)\s*\(", value):
                if function not in FUNCTIONS:
                    blockers.append(f"Function {function!r} is outside the deterministic-expression allowlist.")

    inspect(document)
    return sorted(set(blockers))


def provider_configuration(provider_version: str) -> str:
    if re.fullmatch(r"\d+\.\d+\.\d+", provider_version) is None:
        raise ValueError("Expected an exact AWS provider version.")
    return f'''terraform {{
  required_providers {{
    aws = {{ source = "hashicorp/aws", version = "{provider_version}" }}
  }}
}}
provider "aws" {{
  region                      = "us-east-1"
  access_key                  = "offline-placeholder"
  secret_key                  = "offline-placeholder"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
}}
'''


def planning_environment(directory: Path, cache: Path) -> dict[str, str]:
    environment = isolated_environment()
    home = directory / "home"
    home.mkdir()
    for name in ("config", "credentials"):
        (home / name).write_text("", encoding="utf-8")
    environment.update(
        HOME=str(home), USERPROFILE=str(home), APPDATA=str(home), LOCALAPPDATA=str(home),
        AWS_CONFIG_FILE=str(home / "config"), AWS_SHARED_CREDENTIALS_FILE=str(home / "credentials"),
        AWS_EC2_METADATA_DISABLED="true", AWS_MAX_ATTEMPTS="1",
        TF_IN_AUTOMATION="1", TF_INPUT="0", CHECKPOINT_DISABLE="1",
        TF_CLI_CONFIG_FILE=str(directory / "terraform.rc"), TF_PLUGIN_CACHE_DIR=str(cache),
    )
    return environment


def command(
    executable: str, arguments: list[str], directory: Path, environment: dict[str, str],
    timeout: int = 180,
) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(
        [executable, *arguments], cwd=directory, env=environment,
        capture_output=True, text=True, timeout=timeout, check=False,
    )
    label = arguments[0]
    (directory / f"{label}.stdout.txt").write_text(result.stdout, encoding="utf-8")
    (directory / f"{label}.stderr.txt").write_text(result.stderr, encoding="utf-8")
    return result


def capture(
    case: dict[str, Any], directory: Path, cache: Path, executable: str,
) -> dict[str, Any]:
    source = Path(case["source"])
    if digest(source.read_text(encoding="utf-8")) != case["source_sha256"]:
        raise ValueError("Source changed after preflight.")
    directory.mkdir()
    environment = planning_environment(directory, cache)
    shutil.copyfile(source, directory / "main.tf")
    (directory / "providers.tf").write_text(
        provider_configuration(case["context"]["provider_version"]), encoding="utf-8",
    )
    (directory / "terraform.rc").write_text("disable_checkpoint = true\n", encoding="utf-8")
    original_lock = source.parent / ".terraform.lock.hcl"
    if original_lock.is_file():
        shutil.copyfile(original_lock, directory / original_lock.name)
    arguments = ["init", "-backend=false", "-input=false", "-no-color"]
    if original_lock.is_file():
        arguments.append("-lockfile=readonly")
    result = command(executable, arguments, directory, environment, timeout=300)
    if result.returncode:
        return {"status": "init_failed", "error": result.stderr or result.stdout}
    info_result = command(executable, ["version", "-json"], directory, environment)
    if info_result.returncode:
        return {"status": "version_failed", "error": info_result.stderr or info_result.stdout}
    info = json.loads(info_result.stdout)
    expected = case["context"]
    if (
        info.get("terraform_version") != expected["terraform_version"]
        or info.get("provider_selections", {}).get("registry.terraform.io/hashicorp/aws") != expected["provider_version"]
    ):
        return {"status": "version_mismatch", "error": "Terraform/provider selection differs from the saved study."}
    arguments = ["plan", "-refresh=false", "-input=false", "-lock=false", "-no-color", "-out=plan.out"]
    result = command(executable, arguments, directory, environment)
    if result.returncode:
        return {"status": "plan_failed", "error": result.stderr or result.stdout}
    result = command(executable, ["show", "-json", "plan.out"], directory, environment)
    if result.returncode:
        return {"status": "show_failed", "error": result.stderr or result.stdout}
    plan = json.loads(result.stdout)
    if not isinstance(plan, dict) or not isinstance(plan.get("planned_values"), dict):
        raise TypeError("Terraform did not return plan JSON with planned values.")
    plan_path = directory / "plan.json"
    atomic_json(plan_path, plan)
    provenance = {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "source_sha256": case["source_sha256"],
        "requirements_sha256": case["requirements_sha256"], "context": expected,
        "plan_sha256": file_digest(plan_path),
        "command": [executable, *arguments],
        "configuration_files": {
            name: file_digest(directory / name)
            for name in ("main.tf", "providers.tf", ".terraform.lock.hcl")
        },
        "terraform_executable_sha256": file_digest(Path(executable)),
        "plan_binary_sha256": file_digest(directory / "plan.out"),
        "terraform_version_evidence": info,
        "parser": {"distribution": "bc-python-hcl2", "version": version("bc-python-hcl2")},
        "scope": SCOPE,
        "assumptions": [
            "Empty local state; no backend configuration.",
            "Original main.tf bytes unchanged; auxiliary provider setup replaced with recorded dummy-credential configuration.",
            "Default input values only. No fabricated data-source results or resource IDs.",
            "Refresh disabled; this alone does not prohibit cloud API calls.",
            "No OS-level network isolation. Only preflight-reviewed resource types and expressions are accepted.",
        ],
    }
    atomic_json(directory / "provenance.json", provenance)
    if file_digest(directory / "main.tf") != file_digest(source):
        raise ValueError("Source changed during plan capture.")
    return {"status": "plan_exported", "plan": str(plan_path), "provenance": str(directory / "provenance.json")}


def reusable_plan(case: dict[str, Any], root: Path) -> dict[str, str] | None:
    directory = (root / case["case_id"]).resolve()
    if not directory.is_relative_to(root.resolve()):
        raise ValueError("Existing plan must be inside the supplied reuse root.")
    if not directory.exists():
        return None
    plan_path, provenance_path = directory / "plan.json", directory / "provenance.json"
    provenance = json_object(provenance_path)
    expected = {
        "schema_version": 1, "source_sha256": case["source_sha256"],
        "requirements_sha256": case["requirements_sha256"], "context": case["context"],
        "plan_sha256": file_digest(plan_path),
        "plan_binary_sha256": file_digest(directory / "plan.out"),
    }
    if any(provenance.get(key) != value for key, value in expected.items()):
        raise ValueError("Existing plan provenance does not match the saved case or plan files.")
    files = provenance.get("configuration_files")
    if not isinstance(files, dict) or not {"main.tf", "providers.tf", ".terraform.lock.hcl"} <= files.keys():
        raise ValueError("Existing plan lacks configuration-file evidence.")
    for name, value in files.items():
        path = (directory / name).resolve()
        if not path.is_relative_to(directory) or file_digest(path) != value:
            raise ValueError("Existing plan configuration-file hash mismatch.")
    if files["main.tf"] != file_digest(Path(case["source"])):
        raise ValueError("Existing plan does not bind unchanged source bytes.")
    info = provenance.get("terraform_version_evidence", {})
    plan = json_object(plan_path)
    if (
        info.get("terraform_version") != case["context"]["terraform_version"]
        or info.get("provider_selections", {}).get("registry.terraform.io/hashicorp/aws") != case["context"]["provider_version"]
        or plan.get("terraform_version") != case["context"]["terraform_version"]
        or not isinstance(plan.get("planned_values", {}).get("root_module"), dict)
        or json_object(directory / "capture-status.json").get("status") != "plan_exported"
    ):
        raise ValueError("Existing plan has incompatible version or capture evidence.")
    return {"plan": str(plan_path), "provenance": str(provenance_path)}


def export_batch(
    packet: dict[str, Any], plans: Path, executable: str, *, execute: bool, allow_draft: bool,
    reuse_from: Path | None = None,
) -> dict[str, Any]:
    records = []
    cache = plans / ".provider-cache"
    if execute:
        plans.mkdir(parents=True)
        if reuse_from is not None and (reuse_from / ".provider-cache").is_dir():
            cache = reuse_from / ".provider-cache"
        else:
            cache.mkdir()
    for case in packet["cases"]:
        policy = Path(case["policy_manifest"])
        record = {"case_id": case["case_id"], "scenario_id": case["scenario_id"]}
        if not policy.is_file():
            record.update(status="missing_policy")
        else:
            load_policy(case, policy, allow_draft)
            source = Path(case["source"])
            text = source.read_text(encoding="utf-8")
            if digest(text) != case["source_sha256"]:
                raise ValueError("Source changed after preparation.")
            if digest(case["requirements"]) != case["requirements_sha256"]:
                raise ValueError("Requirements changed after preparation.")
            if re.fullmatch(r"[a-f0-9]{64}", case["case_id"]) is None:
                raise ValueError("Invalid case ID.")
            if case["context"]["target"] != "aws-terraform":
                raise ValueError("Only AWS/Terraform is supported.")
            blockers = preflight(text)
            existing = None if blockers or reuse_from is None else reusable_plan(case, reuse_from)
            if blockers:
                record.update(status="preflight_blocked", blockers=blockers)
            elif existing:
                record.update(existing, status="plan_reused" if execute else "existing_plan_available")
            elif not execute:
                record.update(status="ready_for_authorized_plan")
            else:
                directory = (plans / case["case_id"]).resolve()
                if not directory.is_relative_to(plans.resolve()) or directory.exists():
                    raise ValueError("Plan destination must be a new directory inside the plans root.")
                try:
                    record.update(capture(case, directory, cache, executable))
                except (OSError, ValueError, TypeError, subprocess.SubprocessError) as error:
                    logger.error("Plan capture failed for %s: %s", case["case_id"], error)
                    record.update(status="capture_error", error=str(error))
                if directory.is_dir():
                    atomic_json(directory / "capture-status.json", record)
        if record["status"] in {"init_failed", "version_failed", "version_mismatch", "plan_failed", "show_failed"}:
            logger.error("Plan capture failed for %s: %s", case["case_id"], record["error"])
        records.append(record)
        if execute:
            atomic_json(plans / "batch-progress.json", {
                "complete": len(records) == len(packet["cases"]),
                "expected_cases": len(packet["cases"]), "records": records,
                "status_counts": dict(Counter(item["status"] for item in records)),
            })
    return {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "scope": SCOPE, "execution_authorized": execute, "draft_policy_authorized": allow_draft,
        "status_counts": dict(Counter(record["status"] for record in records)),
        "plans_root": str(plans.resolve()), "records": records,
        "source_runs": packet["source_runs"],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packet", type=Path, required=True)
    parser.add_argument("--plans", type=Path, required=True)
    parser.add_argument("--terraform", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--allow-draft", action="store_true")
    parser.add_argument("--reuse-from", type=Path, help="Reuse hash-verified completed plans; existing evidence is not changed.")
    parser.add_argument("--execute", action="store_true", help="Explicit authorization to invoke Terraform. Never applies.")
    args = parser.parse_args(argv)
    try:
        packet = json_object(args.packet)
        plans, output = args.plans.resolve(), args.output.resolve()
        if output.exists():
            raise ValueError("Choose a new report path.")
        if any(
            path.is_relative_to(Path(source["run"]).resolve())
            for source in packet["source_runs"] for path in (plans, output)
        ):
            raise ValueError("Plan/report outputs must be outside source runs.")
        if args.execute and not args.terraform.resolve().is_file():
            raise ValueError("A local Terraform executable is required.")
        report = export_batch(
            packet, plans, str(args.terraform.resolve()),
            execute=args.execute, allow_draft=args.allow_draft,
            reuse_from=args.reuse_from.resolve() if args.reuse_from else None,
        )
        report["source_packet_sha256"] = file_digest(args.packet)
        output.parent.mkdir(parents=True, exist_ok=True)
        atomic_json(output, report)
        print(json.dumps({"report": str(output), "status_counts": report["status_counts"]}))
        return 2 if any("failed" in key or "error" in key or "mismatch" in key for key in report["status_counts"]) else 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Intent plan export failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
