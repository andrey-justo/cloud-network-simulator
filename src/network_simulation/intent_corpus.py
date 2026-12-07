"""Prepare and report explicitly partial intent-component checks for the AWS corpus."""

from __future__ import annotations

import argparse
import copy
import json
import logging
import shutil
import subprocess
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from network_simulation.intent_evaluation import (
    UPSTREAM,
    evaluate,
    json_object,
    load_policy,
)
from network_simulation.robustness import digest
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json

logger = logging.getLogger(__name__)

# Each selector must identify exactly one bullet in the frozen requirements.
MAPPINGS = {
    11: [("private_vpcs", "Workloads have private IPv4"), ("vpc_nonoverlap", "Workloads have private IPv4"), ("subnet_containment", "Subnet addresses are contained"), ("subnet_public_mapping_disabled", "Do not assign public addresses")],
    12: [("three_subnets", "Each tier has its own subnet"), ("subnet_nonoverlap", "Tier address ranges do not overlap"), ("subnet_containment", "Tier address ranges do not overlap")],
    13: [("two_vpcs", "Private traffic can travel"), ("vpc_nonoverlap", "Network address ranges do not overlap")],
    14: [("three_vpcs", "Each spoke can reach"), ("vpc_nonoverlap", "All network address ranges are disjoint")],
    15: [("additional_vpc_range", "Existing and additional private address ranges"), ("subnet_containment", "Subnet addresses belong")],
    16: [("nat_candidate", "Private workloads can initiate outbound")],
    17: [("private_dns_candidate", "Internal workloads can use a private DNS")],
    18: [("private_dns_candidate", "The application has a private DNS"), ("dns_a_record", "The application has a private DNS")],
    19: [("private_dns_candidate", "Both networks can resolve"), ("two_vpcs", "Both networks can resolve"), ("vpc_nonoverlap", "The two network address ranges")],
    20: [("two_dns_zones", "Application and database services use different"), ("private_dns_candidate", "Neither namespace is publicly hosted")],
    21: [("ingress_443_rule", "Inbound TCP traffic to the application")],
    22: [("ingress_22_rule", "Authorized management clients can reach")],
    23: [("ingress_5432_rule", "Application workloads can connect")],
    24: [("egress_443_rule", "Outbound TCP connections on port 443")],
    25: [("egress_tcp_53_rule", "TCP and UDP port 53")],
    26: [("three_subnets", "All three workload roles"), ("ingress_8080_rule", "Web workloads can initiate"), ("ingress_5432_rule", "Application workloads can initiate")],
    27: [("private_dns_candidate", "Both names are available"), ("dns_alias", "Use a DNS alias")],
    30: [("s3_gateway_endpoint", "The workload subnet routes S3")],
    31: [("eks_private_admin", "The cluster administration endpoint is not exposed")],
    32: [("avoid_10_100", "Node, pod and service addressing")],
    33: [("nat_candidate", "Outbound internet traffic uses controlled"), ("egress_eip_candidate", "Outbound internet traffic uses controlled"), ("multi_zone_subnets", "Losing one availability zone")],
    34: [("egress_443_rule", "Cluster nodes can reach the artifact"), ("egress_5432_rule", "Cluster nodes can reach the database")],
    35: [("eks_network_policy_addon_candidate", "The managed cluster enables a supported network-policy")],
    36: [("dns_outbound_resolver", "Cluster nodes resolve names"), ("dns_forwarding_rule", "Cluster nodes resolve names"), ("multi_zone_subnets", "DNS infrastructure is reachable")],
    37: [("two_eks_clusters", "Neither cluster administration endpoint"), ("eks_private_admin", "Neither cluster administration endpoint"), ("vpc_nonoverlap", "Each environment has nonoverlapping")],
    38: [("multi_zone_subnets", "Node capacity spans at least two")],
    39: [("eks_private_admin", "No public administration endpoint")],
    40: [("flow_log_candidate", "Network-flow telemetry is enabled")],
    41: [("vpn_candidate", "The connection protects traffic"), ("avoid_10_120", "Application addresses do not overlap")],
    42: [("two_vpn_candidates", "At least two independent encrypted paths")],
    43: [("bgp_vpn_candidate", "The cloud-side connection supports BGP")],
    44: [("dns_outbound_resolver", "Cloud workloads resolve enterprise names"), ("dns_forwarding_rule", "Cloud workloads resolve enterprise names"), ("dns_inbound_resolver", "Enterprise clients can resolve cloud names")],
    45: [("ingress_443_rule", "Partner clients in 10.124.0.0/24"), ("vpn_candidate", "Communication is encrypted")],
    46: [("dedicated_link_candidate", "Routing prefers the primary private path"), ("vpn_candidate", "The enterprise range 10.125.0.0/16 retains")],
    47: [("two_vpn_candidates", "Both branch connections protect")],
    48: [("two_vpcs", "Enterprise clients in 10.128.0.0/16"), ("transit_candidate", "Each application network has a private return")],
    49: [("two_vpcs", "Branches and their service environments remain isolated")],
    50: [("vpn_candidate", "Management traffic remains encrypted")],
    51: [("three_vpcs", "All three environments can reach"), ("private_vpcs", "Each environment uses nonoverlapping private"), ("vpc_nonoverlap", "Each environment uses nonoverlapping private")],
    52: [("two_vpcs", "Each region has distinct private"), ("vpc_nonoverlap", "Each region has distinct private")],
    53: [("egress_443_rule", "Applications can reach approved external HTTPS")],
    54: [("two_dns_zones", "Neither namespace is publicly authoritative"), ("private_dns_candidate", "Neither namespace is publicly authoritative")],
    55: [("eks_private_admin", "Nodes and cluster administration are not publicly"), ("vpn_candidate", "Operations clients in 10.131.0.0/24")],
    56: [("avoid_10_132", "Replacement node, pod and service ranges"), ("avoid_10_133", "Replacement node, pod and service ranges"), ("eks_private_admin", "Replacement administration is reachable only")],
    57: [("vpn_candidate", "The external enterprise range 10.134.0.0/16")],
    58: [("dns_forwarding_rule", "Names under corp.example"), ("dns_outbound_resolver", "Names under corp.example")],
    59: [("ingress_443_rule", "Partner clients in 10.136.0.0/24")],
    60: [("three_vpcs", "The three environments have distinct private"), ("vpc_nonoverlap", "The three environments have distinct private"), ("flow_log_candidate", "Network-flow telemetry is enabled")],
}

SCOPES = {
    "private_vpcs": "Only RFC1918 primary CIDRs of declared managed VPCs, not workload addresses.",
    "vpc_nonoverlap": "Only overlap among declared managed VPC primary CIDRs. A single VPC satisfies this narrow condition.",
    "subnet_nonoverlap": "Declared subnet CIDRs. Overlap is contradicted only with a known equal VPC ID; ambiguous overlaps remain indeterminate.",
    "subnet_containment": "Subnet CIDRs contained in an ID-matched VPC primary or declared associated secondary CIDR. Unknown IDs/ranges remain indeterminate.",
    "subnet_public_mapping_disabled": "Only map_public_ip_on_launch on declared subnets, not per-workload public addresses.",
    "two_vpcs": "At least two managed VPC declarations. Does not establish roles, isolation, associations, regions, or reachability. Alternatives remain indeterminate.",
    "three_vpcs": "At least three managed VPC declarations. Does not establish environment roles, isolation, or reachability. Alternatives remain indeterminate.",
    "three_subnets": "At least three subnet declarations, not tier identity, associations, or isolation. Alternatives remain indeterminate.",
    "additional_vpc_range": "An additional VPC IPv4 CIDR association declaration, not preservation or workload placement.",
    "nat_candidate": "A NAT gateway declaration only, not routes, associations, filtering, or actual egress. Alternative egress architectures remain indeterminate.",
    "egress_eip_candidate": "An EIP declaration only, not its association with the intended egress path.",
    "private_dns_candidate": "At least one private-zone candidate with a VPC block or private service-discovery namespace. Not every namespace, exact name, association, or DNS reachability.",
    "two_dns_zones": "At least two namespace/zone declarations, not privacy, names, sharing, or visibility isolation.",
    "dns_a_record": "An A-record declaration only, not its address privacy, intended zone, or resolution.",
    "dns_alias": "A CNAME or alias declaration only, not its target, private namespace, or resolution.",
    "dns_inbound_resolver": "An inbound resolver endpoint declaration, not forwarding, return paths, or availability.",
    "dns_outbound_resolver": "An outbound resolver endpoint declaration, not destination, rules, return paths, or availability.",
    "dns_forwarding_rule": "A resolver-rule declaration only, not rule type, suffix, targets, associations, or failover.",
    "s3_gateway_endpoint": "A Gateway endpoint with an S3 service name, not route-table attachment or approved-bucket policy.",
    "eks_private_admin": "Endpoint privacy flags on declared EKS clusters, not workload exposure, access controls, or actual administration reachability.",
    "two_eks_clusters": "At least two managed cluster declarations, not environment identity or network separation.",
    "eks_network_policy_addon_candidate": "A VPC CNI addon declaration only, not enabled enforcement or compatibility. Other enforcement mechanisms remain indeterminate.",
    "multi_zone_subnets": "Subnets have at least two known availability-zone names, not node placement or continuity of every path.",
    "flow_log_candidate": "A flow-log declaration only, not successful delivery, destination access, or environment attribution.",
    "vpn_candidate": "A VPN connection declaration only, not its encryption configuration, peers, routes, or operational state.",
    "two_vpn_candidates": "At least two VPN connection declarations, not independent gateways, fault domains, or usable redundant paths.",
    "bgp_vpn_candidate": "A VPN with static_routes_only=false, not correct BGP peers, advertisement scope, or learned routes.",
    "dedicated_link_candidate": "A private/transit virtual-interface declaration, not carrier delivery, route preference, or failover.",
    "transit_candidate": "A transit-gateway declaration only, not attachments, propagation, return routes, or isolation.",
    "ingress_443_rule": "An explicit TCP ingress rule range includes 443, not its intended source/target or exclusion of other ports.",
    "ingress_22_rule": "An explicit TCP ingress rule range includes 22, not source restriction or correct workload binding.",
    "ingress_5432_rule": "An explicit TCP ingress rule range includes 5432, not source restriction, intended direction, or target binding.",
    "ingress_8080_rule": "An explicit TCP ingress rule range includes 8080, not source restriction or target binding.",
    "egress_443_rule": "An explicit TCP egress rule range includes 443, not intended destination or exclusion of other traffic.",
    "egress_5432_rule": "An explicit TCP egress rule range includes 5432, not the database destination, return path, or exclusion of other traffic.",
    "egress_tcp_53_rule": "An explicit TCP egress rule range includes 53, not UDP support, approved resolver addresses, or exclusive DNS access.",
    "avoid_10_100": "Declared VPC/subnet primary CIDRs avoid 10.100.0.0/16, not pod/service addressing or capacity.",
    "avoid_10_120": "Declared VPC/subnet primary CIDRs avoid 10.120.0.0/16, not all application addressing.",
    "avoid_10_132": "Declared VPC/subnet primary CIDRs avoid 10.132.0.0/16, not pod/service ranges or migration behavior.",
    "avoid_10_133": "Declared VPC/subnet primary CIDRs avoid 10.133.0.0/16, not pod/service ranges or migration behavior.",
}


def prepare_corpus(
    base: dict[str, Any], directory: Path, library: Path, *, evidence_kind: str = "terraform_plan",
) -> dict[str, Any]:
    if directory.exists():
        raise ValueError("Choose a new corpus directory; existing evidence is not overwritten.")
    if evidence_kind not in {"terraform_plan", "terraform_hcl_source"}:
        raise ValueError("Unsupported intent evidence kind.")
    packet = copy.deepcopy(base)
    representatives: dict[str, dict[str, Any]] = {}
    for case in packet["cases"]:
        sid = case["scenario_id"]
        if int(sid.removeprefix("NET-")) not in MAPPINGS:
            raise ValueError(f"No reviewed mapping draft for {sid}.")
        previous = representatives.setdefault(sid, case)
        if any(previous[key] != case[key] for key in ("requirements_sha256", "specification_sha256", "context")):
            raise ValueError(f"Scenario requirements or context differ across cases: {sid}")
    manifests = {}
    for sid, case in representatives.items():
        bullets = [line[2:] for line in case["requirements"].splitlines() if line.startswith("- ")]
        checks = []
        for check_id, selector in MAPPINGS[int(sid.removeprefix("NET-"))]:
            matches = [line for line in bullets if selector in line]
            if len(matches) != 1:
                raise ValueError(f"Expected exactly one frozen requirement match: {sid}/{selector}")
            scope = SCOPES[check_id]
            if evidence_kind == "terraform_hcl_source":
                if check_id == "subnet_containment":
                    scope = "Literal/default-resolved subnet CIDR containment in primary or directly associated secondary ranges through an exact reference to a root singleton VPC. Unknown secondary ranges/bindings prevent negative proof; no cloud IDs are inferred."
                elif check_id == "subnet_nonoverlap":
                    scope = "Root subnet CIDRs. Overlap is contradicted only with an exact common singleton-VPC reference; ambiguous relationships remain unknown."
                scope += " Source mode: only known-enabled root declarations, literal values and direct var/local aliases under declared input defaults; no provider defaults, functions, templates, module expansion, or cloud values."
            checks.append({"id": check_id, "requirement_quote": matches[0], "scope": scope})
        manifests[sid] = {
            "schema_version": 1, "scenario_id": sid,
            "requirements_sha256": case["requirements_sha256"],
            "specification_sha256": case["specification_sha256"],
            "context": case["context"],
            "policy": "intent.rego", "policy_sha256": file_digest(library),
            "query": "data.harness_intent.checks", "project_checks": True,
            "evidence_kind": evidence_kind,
            "coverage": "partial", "checks": checks,
            "uncovered_obligations": [
                "Only the declared component/property slices are checked. No requirement is certified complete.",
                "Presence of a resource or allowed-port rule does not establish binding, isolation, or end-to-end behavior.",
                *[f"Not fully assessed: {line}" for line in bullets],
            ],
            "review": {
                "status": "draft", "reviewer": None, "reviewed_at": None,
                "notes": "AI-assisted retrospective draft. Synthetic tests are not independent review. Supported component checks are not whole-obligation satisfaction.",
            },
            "attribution": {**UPSTREAM, "policy_origin": "New partial mappings for the harness scenarios, not published IaC-Eval task policies."},
        }
    directory.mkdir(parents=True)
    policies = directory / "policies"
    policies.mkdir()
    shutil.copyfile(library, policies / "intent.rego")
    for sid, manifest in sorted(manifests.items()):
        atomic_json(policies / f"{sid}.json", manifest)
    for case in packet["cases"]:
        path = (policies / f"{case['scenario_id']}.json").resolve()
        case.update(policy_manifest=str(path), policy_status="unapproved_policy")
        load_policy(case, path, True)
    for record in packet["records"]:
        if record["case_id"]:
            record["status"] = "unapproved_policy"
    packet["workflow_statuses"] = dict(Counter(record["status"] for record in packet["records"]))
    packet["policy_scope"] = "Retrospective draft component/property checks, not complete intent specifications."
    packet["evidence_kind"] = evidence_kind
    atomic_json(directory / "packet.json", packet)
    return {"scenario_policies": len(manifests), "unique_cases": len(packet["cases"]), "packet": str(directory / "packet.json")}


def evaluate_corpus(
    packet: dict[str, Any], planning: dict[str, Any], directory: Path, opa: str,
    *, allow_draft: bool = False,
) -> dict[str, Any]:
    if directory.exists():
        raise ValueError("Choose a new results directory.")
    cases = {case["case_id"]: case for case in packet["cases"]}
    planned = {record["case_id"]: record for record in planning["records"]}
    if len(cases) != len(packet["cases"]) or len(planned) != len(planning["records"]) or set(cases) != set(planned):
        raise ValueError("Planning report must cover exactly the unique packet cases.")
    if planning["source_runs"] != packet["source_runs"] or any(
        planned[key]["scenario_id"] != case["scenario_id"] for key, case in cases.items()
    ):
        raise ValueError("Planning report scenario/source identities do not match the packet.")
    directory.mkdir(parents=True)
    results = {}
    for case_id, case in cases.items():
        record = dict(planned[case_id])
        if record["status"] in {"plan_exported", "plan_reused"}:
            try:
                result = evaluate(
                    case, Path(case["policy_manifest"]), Path(record["plan"]),
                    Path(record["provenance"]), opa=opa, allow_draft=allow_draft,
                )
            except (OSError, ValueError, TypeError, KeyError, RuntimeError, subprocess.SubprocessError) as error:
                logger.error("Intent evaluation failed for %s: %s", case_id, error)
                record.update(status="evaluation_error", error=str(error))
            else:
                output = directory / f"{case_id}.json"
                atomic_json(output, result)
                record.update(status="evaluated_preliminary", evaluation=str(output), checks=result["checks"])
        results[case_id] = record
    return summarize_results(
        packet, results, directory, allow_draft=allow_draft,
        scope="Draft component/property checks on real plans; not whole-obligation, runtime, or general security conformance.",
        inputs={"planning_report_sha256": digest(json.dumps(planning, sort_keys=True, ensure_ascii=False))},
        limitations=[
            "Blocked/failed plans are unassessed, never semantic failures or zero scores.",
            "Plans use recorded auxiliary dummy-credential provider configuration, not OS-level network isolation.",
        ],
    )


def summarize_results(
    packet: dict[str, Any], results: dict[str, dict[str, Any]], directory: Path, *,
    allow_draft: bool, scope: str, inputs: dict[str, Any], limitations: list[str],
) -> dict[str, Any]:
    records = []
    for original in packet["records"]:
        record = dict(original)
        if record["case_id"]:
            result = results[record["case_id"]]
            record["status"] = result["status"]
            for key in ("checks", "evaluation", "blockers", "error", "source_evidence", "unknown_count"):
                if key in result:
                    record[key] = result[key]
        records.append(record)
    groups: dict[tuple[str, str, str, str], list[dict[str, Any]]] = defaultdict(list)
    for record in records:
        groups[(record["target"], record["scenario_id"], record["model"], record["condition"])].append(record)
    counts: dict[str, Counter[str]] = defaultdict(Counter)
    for result in results.values():
        for check, label in result.get("checks", {}).items():
            counts[check][label] += 1
    report = {
        "schema_version": 1, "created_at_utc": datetime.now(UTC).isoformat(),
        "scope": scope,
        "evidence_kind": packet.get("evidence_kind", "terraform_plan"),
        "whole_requirement_conformance_rate": None,
        "draft_policy_authorized": allow_draft,
        "input_identity": {
            "hash_convention": "SHA256 of sorted-key, ensure_ascii=False JSON, not original file bytes.",
            "packet_sha256": digest(json.dumps(packet, sort_keys=True, ensure_ascii=False)),
            **inputs,
            "source_runs": packet["source_runs"],
        },
        "workflow_statuses": dict(Counter(record["status"] for record in records)),
        "unique_case_statuses": dict(Counter(record["status"] for record in results.values())),
        "unique_check_outcomes": {key: dict(value) for key, value in sorted(counts.items())},
        "records": records, "cases": list(results.values()),
        "groups": [
            {"target": key[0], "scenario_id": key[1], "model": key[2], "condition": key[3],
             "statuses": dict(Counter(row["status"] for row in rows))}
            for key, rows in sorted(groups.items())
        ],
        "limitations": [
            "Policies are retrospective drafts, not independently approved.",
            "Every policy is partial. Component presence and permissive rule presence are not end-to-end conformance.",
            "Resource alternatives outside a check's representation remain indeterminate.",
            "No fabricated data-source results, resource IDs, or cloud accounts.",
            "Related scenarios, shared artifacts, one repetition, and collection periods prevent independent model-ranking inference.",
            *limitations,
        ],
    }
    atomic_json(directory / "summary.json", report)
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    prep = commands.add_parser("prepare")
    prep.add_argument("--library", type=Path, default=Path("policies") / "aws" / "intent-components.rego")
    run = commands.add_parser("evaluate")
    run.add_argument("--planning-report", type=Path, required=True)
    run.add_argument("--opa", type=Path, required=True)
    run.add_argument("--allow-draft", action="store_true", help="Explicit opt-in to preliminary, unapproved checks.")
    for subcommand in (prep, run):
        subcommand.add_argument("--packet", type=Path, required=True)
        subcommand.add_argument("--output-directory", type=Path, required=True)
    args = parser.parse_args(argv)
    try:
        packet = json_object(args.packet)
        output = args.output_directory.resolve()
        if any(output.is_relative_to(Path(source["run"]).resolve()) for source in packet["source_runs"]):
            raise ValueError("Outputs must be outside source runs.")
        if args.command == "prepare":
            report = prepare_corpus(packet, output, args.library)
        else:
            if not args.opa.is_file():
                raise ValueError("A local OPA executable is required.")
            planning = json_object(args.planning_report)
            # Plans bind source/context, not the policy revision selected later.
            report = evaluate_corpus(
                packet, planning, output, str(args.opa.resolve()), allow_draft=args.allow_draft,
            )
            report = {key: report[key] for key in ("workflow_statuses", "unique_case_statuses")}
        print(json.dumps(report))
        return 2 if report.get("unique_case_statuses", {}).get("evaluation_error", 0) else 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(2, f"Intent corpus evaluation failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
