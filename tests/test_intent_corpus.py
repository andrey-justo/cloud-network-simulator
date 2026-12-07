import copy
import json
import shutil

import pytest
from test_intent_evaluation import OPA, ROOT, case_fixture, plan_fixture

from network_simulation.intent_corpus import evaluate_corpus, prepare_corpus
from network_simulation.intent_evaluation import evaluate
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json

LIBRARY = ROOT / "policies" / "aws" / "intent-components.rego"


def component_policy(tmp_path, case, identifiers):
    shutil.copyfile(LIBRARY, tmp_path / "intent.rego")
    manifest = {
        "schema_version": 1, "scenario_id": case["scenario_id"],
        "requirements_sha256": case["requirements_sha256"],
        "specification_sha256": case["specification_sha256"], "context": case["context"],
        "policy": "intent.rego", "policy_sha256": file_digest(LIBRARY),
        "query": "data.harness_intent.checks", "project_checks": True,
        "coverage": "partial",
        "checks": [{"id": key, "requirement_quote": "Workloads have private IPv4 addresses"} for key in identifiers],
        "uncovered_obligations": ["Synthetic fixture, not study evidence."],
        "review": {"status": "draft"},
    }
    path = tmp_path / "policy.json"
    atomic_json(path, manifest)
    return path


def resource(kind, values):
    return {"address": f"{kind}.fixture", "mode": "managed", "type": kind, "values": values}


@pytest.mark.parametrize(("resources", "expected"), [
    ([], {"private_vpcs": "indeterminate", "private_dns_candidate": "indeterminate", "eks_private_admin": "indeterminate"}),
    ([resource("aws_vpc", {"cidr_block": "10.0.0.0/16"})], {"private_vpcs": "supported"}),
    ([resource("aws_vpc", {"cidr_block": "8.0.0.0/16"})], {"private_vpcs": "contradicted"}),
    ([resource("aws_vpc", {})], {"private_vpcs": "indeterminate"}),
    ([resource("aws_vpc", {"cidr_block": "10.0.0.0/16"}),
      resource("aws_vpc", {"cidr_block": "10.0.1.0/24"})], {"vpc_nonoverlap": "contradicted"}),
    ([resource("aws_subnet", {"vpc_id": "vpc-one", "cidr_block": "10.0.0.0/24"}),
      resource("aws_subnet", {"vpc_id": "vpc-one", "cidr_block": "10.0.0.128/25"})],
     {"subnet_nonoverlap": "contradicted"}),
    ([resource("aws_subnet", {"cidr_block": "10.0.0.0/24"}),
      resource("aws_subnet", {"cidr_block": "10.0.0.128/25"})],
     {"subnet_nonoverlap": "indeterminate", "subnet_containment": "indeterminate"}),
    ([resource("aws_vpc", {"id": "vpc-one", "cidr_block": "10.0.0.0/16"}),
      resource("aws_subnet", {"vpc_id": "vpc-one", "cidr_block": None}),
      resource("aws_subnet", {"vpc_id": "vpc-one", "cidr_block": "10.0.1.0/24"})],
     {"subnet_nonoverlap": "indeterminate", "subnet_containment": "indeterminate"}),
    ([resource("aws_vpc", {"id": "vpc-one", "cidr_block": "10.0.0.0/16"}),
      resource("aws_vpc_ipv4_cidr_block_association", {"vpc_id": "vpc-one", "cidr_block": "10.1.0.0/16"}),
      resource("aws_subnet", {"vpc_id": "vpc-one", "cidr_block": "10.1.1.0/24"})],
     {"subnet_containment": "supported"}),
    ([resource("aws_route53_zone", {"vpc": [{"vpc_id": None}]})], {"private_dns_candidate": "supported"}),
    ([resource("aws_route53_zone", {"vpc": []})], {"private_dns_candidate": "indeterminate"}),
    ([resource("aws_eks_cluster", {"vpc_config": [{"endpoint_public_access": True}]})],
     {"eks_private_admin": "contradicted"}),
    ([resource("aws_eks_cluster", {"vpc_config": [{
        "endpoint_public_access": False, "endpoint_private_access": True,
    }]})], {"eks_private_admin": "supported"}),
    ([resource("aws_eks_cluster", {"vpc_config": [{"endpoint_public_access": False}]})],
     {"eks_private_admin": "indeterminate"}),
    ([resource("aws_security_group", {"ingress": [
        {"protocol": "tcp", "from_port": 0, "to_port": 65535, "cidr_blocks": ["0.0.0.0/0"]},
    ]})], {"ingress_443_rule": "supported"}),
    ([resource("aws_vpc_security_group_egress_rule", {"ip_protocol": "tcp", "from_port": 443, "to_port": 443})],
     {"egress_443_rule": "supported", "ingress_443_rule": "indeterminate"}),
    ([resource("aws_eks_addon", {"addon_name": "coredns"})],
     {"eks_network_policy_addon_candidate": "indeterminate"}),
    ([resource("aws_vpc", {"cidr_block": "10.100.0.0/20"})], {"avoid_10_100": "contradicted"}),
])
def test_real_opa_component_labels_and_explicit_scope(tmp_path, resources, expected):
    case = case_fixture(tmp_path)
    plan_path, provenance_path = plan_fixture(tmp_path, case)
    plan = json.loads(plan_path.read_text())
    plan["planned_values"]["root_module"] = {"child_modules": [{"resources": resources}]}
    atomic_json(plan_path, plan)
    provenance = json.loads(provenance_path.read_text())
    provenance["plan_sha256"] = file_digest(plan_path)
    atomic_json(provenance_path, provenance)
    policy = component_policy(tmp_path, case, list(expected))
    result = evaluate(case, policy, plan_path, provenance_path, opa=OPA, allow_draft=True)
    assert result["checks"] == expected
    assert result["overall_requirement_conformance"] == "not_established_partial_coverage"


def test_projected_missing_check_is_an_error_not_an_omitted_obligation(tmp_path):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case)
    policy = component_policy(tmp_path, case, ["missing_check"])
    with pytest.raises(ValueError, match="missing, extra, or invalid"):
        evaluate(case, policy, plan, provenance, opa=OPA, allow_draft=True)


def test_preparation_preserves_inputs_and_rejects_unmatched_frozen_requirements(tmp_path):
    case = case_fixture(tmp_path)
    original = {"cases": [case], "records": [], "source_runs": []}
    preserved = copy.deepcopy(original)
    result = prepare_corpus(original, tmp_path / "prepared", LIBRARY)
    assert result["scenario_policies"] == 1
    assert original == preserved
    original["cases"][0]["requirements"] = "- A changed requirement.\n"
    with pytest.raises(ValueError, match="frozen requirement match"):
        prepare_corpus(original, tmp_path / "mismatched", LIBRARY)
    assert not (tmp_path / "mismatched").exists()


def test_corpus_accounting_keeps_blocked_and_unsupported_outcomes_unscored(tmp_path):
    case = case_fixture(tmp_path)
    records = [
        {"case_id": case["case_id"], "scenario_id": "NET-11", "target": "aws-terraform", "model": "fixture",
         "condition": condition, "status": "unapproved_policy"}
        for condition in ("one_shot", "tool_feedback")
    ]
    records.append({
        "case_id": None, "scenario_id": "NET-11", "target": "azure-bicep", "model": "fixture",
        "condition": "one_shot", "status": "unsupported_target",
    })
    packet = {"cases": [case], "records": records, "source_runs": []}
    planning = {"records": [{"case_id": case["case_id"], "scenario_id": "NET-11",
                             "status": "preflight_blocked", "blockers": ["Data lookup"]}],
                "source_runs": []}
    report = evaluate_corpus(packet, planning, tmp_path / "results", OPA)
    assert report["workflow_statuses"] == {"preflight_blocked": 2, "unsupported_target": 1}
    assert report["unique_case_statuses"] == {"preflight_blocked": 1}
    assert report["whole_requirement_conformance_rate"] is None
    assert report["unique_check_outcomes"] == {}
    assert len(report["groups"]) == 3
    planning["records"][0]["scenario_id"] = "NET-12"
    with pytest.raises(ValueError, match="identities"):
        evaluate_corpus(packet, planning, tmp_path / "mismatched", OPA)


def test_corpus_draft_gate_and_plan_reuse_across_policy_revisions(tmp_path):
    case = case_fixture(tmp_path)
    case["policy_manifest"] = str(component_policy(tmp_path, case, ["private_vpcs"]))
    plan, provenance = plan_fixture(tmp_path, case)
    packet = {
        "cases": [case], "source_runs": [],
        "records": [{"case_id": case["case_id"], "scenario_id": "NET-11", "target": "aws-terraform",
                     "model": "fixture", "condition": "one_shot", "status": "unapproved_policy"}],
    }
    planning = {
        "source_runs": [], "source_packet_sha256": "a-prior-policy-packet",
        "records": [{"case_id": case["case_id"], "scenario_id": "NET-11", "status": "plan_exported",
                     "plan": str(plan), "provenance": str(provenance)}],
    }
    refused = evaluate_corpus(packet, planning, tmp_path / "refused", "must-not-run")
    assert refused["unique_case_statuses"] == {"evaluation_error": 1}
    assert "not independently approved" in refused["cases"][0]["error"]
    allowed = evaluate_corpus(packet, planning, tmp_path / "allowed", OPA, allow_draft=True)
    assert allowed["unique_case_statuses"] == {"evaluated_preliminary": 1}
    assert allowed["draft_policy_authorized"] is True
    assert allowed["cases"][0]["checks"] == {"private_vpcs": "supported"}
