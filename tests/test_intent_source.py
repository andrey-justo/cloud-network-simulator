import json
import subprocess
from pathlib import Path

import pytest
from test_intent_corpus import LIBRARY, component_policy
from test_intent_evaluation import OPA, case_fixture

from network_simulation.intent_corpus import prepare_corpus
from network_simulation.intent_evaluation import evaluate
from network_simulation.intent_source import (
    KIND,
    evaluate_source,
    evaluate_source_corpus,
    source_evidence,
)
from network_simulation.robustness import digest
from network_simulation.study_state import atomic_json


def source_case(tmp_path, text, checks):
    case = case_fixture(tmp_path)
    source = Path(case["source"])
    source.write_text(text, encoding="utf-8")
    case["source_sha256"] = digest(source.read_text())
    case["case_id"] = digest(json.dumps({key: case[key] for key in (
        "source_sha256", "requirements_sha256", "specification_sha256", "context",
    )}, sort_keys=True))
    policy_path = component_policy(tmp_path, case, checks)
    policy = json.loads(policy_path.read_text())
    policy["evidence_kind"] = KIND
    for check in policy["checks"]:
        check["scope"] = "Synthetic source-policy fixture, not study evidence."
    atomic_json(policy_path, policy)
    case["policy_manifest"] = str(policy_path)
    return case


def test_source_defaults_aliases_and_cloud_dependencies_are_explicit():
    evidence = source_evidence(
        'variable "network" { default = { cidr = "10.0.0.0/16" } }\n'
        'locals { net = var.network }\n'
        'data "aws_availability_zones" "zones" {}\n'
        'resource "aws_vpc" "net" { cidr_block = local.net.cidr }\n'
        'resource "aws_subnet" "one" {\n'
        'vpc_id = aws_vpc.net.id\ncidr_block = cidrsubnet(aws_vpc.net.cidr_block, 8, 0)\n'
        'availability_zone = data.aws_availability_zones.zones.names[0]\n}\n'
    )
    assert evidence["evidence_kind"] == KIND
    assert "planned_values" not in evidence
    vpc, subnet = evidence["declarations"]
    assert vpc["values"]["cidr_block"] == "10.0.0.0/16"
    assert "id" not in vpc["values"]
    assert "cidr_block" not in subnet["values"] and "availability_zone" not in subnet["values"]
    assert subnet["references"] == {"vpc_id": "aws_vpc.net"}
    assert evidence["data_sources"] == [{"type": "aws_availability_zones", "name": "zones", "evaluated": False}]
    assert evidence["unknowns"]


@pytest.mark.parametrize(("extra", "expected"), [
    ('resource "aws_vpc" "other" {\ncount = 0\ncidr_block = "8.0.0.0/16"\n}\n', "supported"),
    ('variable "enabled" { type = bool }\nresource "aws_vpc" "other" {\ncount = var.enabled ? 1 : 0\ncidr_block = "8.0.0.0/16"\n}\n', "indeterminate"),
    ('resource "aws_vpc" "other" { cidr_block = "8.0.0.0/16" }\n', "contradicted"),
])
def test_source_activation_does_not_ignore_unknown_or_include_disabled_resources(tmp_path, extra, expected):
    case = source_case(tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n' + extra,
                       ["private_vpcs"])
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"private_vpcs": expected}


@pytest.mark.parametrize(("binding", "cidr", "expected"), [
    ("aws_vpc.net.id", '"10.0.1.0/24"', "supported"),
    ("aws_vpc.net.id", '"10.1.0.0/24"', "contradicted"),
    ('replace(aws_vpc.net.id, "x", "y")', '"10.0.1.0/24"', "indeterminate"),
    ("aws_vpc.net.id", 'cidrsubnet(aws_vpc.net.cidr_block, 8, 0)', "indeterminate"),
])
def test_source_containment_uses_exact_references_not_any_mentioned_resource(tmp_path, binding, cidr, expected):
    case = source_case(
        tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n'
        f'resource "aws_subnet" "one" {{\nvpc_id = {binding}\ncidr_block = {cidr}\n}}\n',
        ["subnet_containment"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"subnet_containment": expected}
    evidence = json.loads(Path(result["source_evidence"]).read_text())
    assert all("id" not in resource["values"] for resource in evidence["declarations"])


def test_known_counts_and_duplicate_ranges_are_not_a_singleton_nonoverlap_pass(tmp_path):
    case = source_case(
        tmp_path, 'resource "aws_vpc" "net" {\ncount = 3\ncidr_block = "10.0.0.0/16"\n}\n',
        ["three_vpcs", "vpc_nonoverlap"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"three_vpcs": "supported", "vpc_nonoverlap": "contradicted"}


@pytest.mark.parametrize(("secondary", "subnet", "expected"), [
    ('"10.1.0.0/16"', "10.1.1.0/24", "supported"),
    ('"10.1.0.0/16"', "10.2.1.0/24", "contradicted"),
    ("var.extra_cidr", "10.2.1.0/24", "indeterminate"),
])
def test_source_containment_accounts_for_secondary_ranges_and_unknowns(tmp_path, secondary, subnet, expected):
    case = source_case(
        tmp_path, 'variable "extra_cidr" { type = string }\n'
        'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n'
        'resource "aws_vpc_ipv4_cidr_block_association" "extra" {\n'
        f'vpc_id = aws_vpc.net.id\ncidr_block = {secondary}\n}}\n'
        f'resource "aws_subnet" "one" {{\nvpc_id = aws_vpc.net.id\ncidr_block = "{subnet}"\n}}\n',
        ["subnet_containment"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"subnet_containment": expected}


@pytest.mark.parametrize("other", [
    (
        'variable "network_id" { type = string }\n'
        'resource "aws_vpc_ipv4_cidr_block_association" "extra" {\n'
        'vpc_id = var.network_id\ncidr_block = "10.2.0.0/16"\n}\n'
    ),
    'module "unknown_ranges" { source = "./not-expanded" }\n',
])
def test_source_unknown_range_bindings_or_modules_cannot_prove_noncontainment(tmp_path, other):
    case = source_case(
        tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n'
        'resource "aws_subnet" "one" {\nvpc_id = aws_vpc.net.id\ncidr_block = "10.2.1.0/24"\n}\n' + other,
        ["subnet_containment"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"subnet_containment": "indeterminate"}


def test_known_instance_keys_do_not_fabricate_each_value_cidrs(tmp_path):
    case = source_case(
        tmp_path, 'variable "networks" { default = { a = "10.0.0.0/16", b = "10.1.0.0/16" } }\n'
        'resource "aws_vpc" "net" {\nfor_each = var.networks\ncidr_block = each.value\n}\n',
        ["two_vpcs", "private_vpcs", "vpc_nonoverlap"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {
        "two_vpcs": "supported", "private_vpcs": "indeterminate", "vpc_nonoverlap": "indeterminate",
    }


def test_repeated_literal_subnet_in_one_directly_referenced_vpc_is_overlap(tmp_path):
    case = source_case(
        tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n'
        'resource "aws_subnet" "one" {\ncount = 2\nvpc_id = aws_vpc.net.id\ncidr_block = "10.0.1.0/24"\n}\n',
        ["subnet_nonoverlap"],
    )
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"subnet_nonoverlap": "contradicted"}


def test_unresolved_functions_dynamic_blocks_and_nested_cycles_never_execute():
    evidence = source_evidence(
        'locals { loop = { nested = local.loop } }\n'
        'data "external" "ignored" { program = ["must-not-run"] }\n'
        'module "ignored" { source = "https://example.invalid/module.zip" }\n'
        'resource "aws_vpc" "net" {\ncidr_block = file("must-not-read.txt")\ntags = local.loop\n}\n'
        'resource "aws_security_group" "group" {\n'
        'dynamic "ingress" {\nfor_each = var.rules\ncontent {\nfrom_port = 443\nto_port = 443\n}\n}\n}\n'
    )
    assert "cidr_block" not in evidence["declarations"][0]["values"]
    assert "ingress" not in evidence["declarations"][1]["values"]
    assert evidence["modules_not_expanded"] == ["ignored"]
    assert len(evidence["unknowns"]) >= 3


def test_source_mode_never_applies_provider_defaults_or_invokes_terraform(tmp_path, monkeypatch):
    case = source_case(
        tmp_path, 'terraform {\nrequired_providers {\naws = { source = "hashicorp/aws" }\n}\n}\n'
        'data "aws_caller_identity" "ignored" {}\n'
        'resource "aws_eks_cluster" "one" {\nvpc_config {\nendpoint_private_access = true\n}\n}\n',
        ["eks_private_admin"],
    )
    run = subprocess.run
    calls = []

    def opa_only(arguments, **kwargs):
        assert Path(arguments[0]).resolve() == Path(OPA).resolve()
        calls.append(arguments[1])
        return run(arguments, **kwargs)

    monkeypatch.setattr(subprocess, "run", opa_only)
    result = evaluate_source(case, tmp_path / "evaluation", OPA, allow_draft=True)
    assert result["checks"] == {"eks_private_admin": "indeterminate"}
    assert calls == ["version", "capabilities", "eval"]


def test_source_policy_gate_binding_and_method_separation(tmp_path):
    case = source_case(tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n', ["private_vpcs"])
    with pytest.raises(ValueError, match="not independently approved"):
        evaluate_source(case, tmp_path / "refused", "must-not-run", allow_draft=False)
    with pytest.raises(ValueError, match="source-level policy"):
        evaluate(case, Path(case["policy_manifest"]), tmp_path / "not-a-plan", tmp_path / "not-provenance",
                 opa="must-not-run", allow_draft=True)
    Path(case["source"]).write_text("# changed")
    with pytest.raises(ValueError, match="changed"):
        evaluate_source(case, tmp_path / "changed", "must-not-run", allow_draft=True)


def test_full_source_accounting_keeps_unsupported_targets_separate(tmp_path):
    case = source_case(tmp_path, 'resource "aws_vpc" "net" { cidr_block = "10.0.0.0/16" }\n', ["private_vpcs"])
    base = {
        "cases": [case], "source_runs": [],
        "records": [
            {"case_id": case["case_id"], "target": "aws-terraform", "scenario_id": "NET-11",
             "model": "fixture", "condition": condition, "status": "unapproved_policy"}
            for condition in ("one_shot", "tool_feedback")
        ],
    }
    base["records"].append({
        "case_id": None, "target": "azure-bicep", "scenario_id": "NET-11",
        "model": "fixture", "condition": "one_shot", "status": "unsupported_target",
    })
    prepared = tmp_path / "prepared"
    prepare_corpus(base, prepared, LIBRARY, evidence_kind=KIND)
    packet = json.loads((prepared / "packet.json").read_text())
    report = evaluate_source_corpus(packet, tmp_path / "results", OPA, allow_draft=True)
    assert report["workflow_statuses"] == {"evaluated_source_preliminary": 2, "unsupported_target": 1}
    assert report["unique_case_statuses"] == {"evaluated_source_preliminary": 1}
    assert len(report["groups"]) == 3
    assert report["whole_requirement_conformance_rate"] is None
