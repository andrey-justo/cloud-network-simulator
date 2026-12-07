import copy
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from network_simulation.intent_evaluation import (
    evaluate,
    load_policy,
    main,
    parse_findings,
    prepare,
)
from network_simulation.robustness import digest
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json

ROOT = Path(__file__).resolve().parents[1]
POLICY = ROOT / "experiments" / "intent-policies" / "NET-11" / "aws-terraform" / "policy.json"
OPA = shutil.which("opa") or str(ROOT / ".tools" / "opa" / "opa.exe")
REQUIREMENTS = """Isolated private network

Provide private addressing for a workload without direct Internet exposure.

Requirements:
- Workloads have private IPv4 addresses in a nonoverlapping address space.
- Subnet addresses are contained within the network address space.

Required connectivity:
- Workloads in the same subnet can communicate privately.
- Unsolicited Internet access to workloads is blocked.

Security requirements:
- Do not assign public addresses to workloads.
"""


def case_fixture(tmp_path):
    source = tmp_path / "main.tf"
    source.write_text("# Synthetic fixture, not study evidence\n", encoding="utf-8")
    manifest = json.loads(POLICY.read_text(encoding="utf-8"))
    return {
        "case_id": "synthetic-case", "scenario_id": "NET-11", "source": str(source),
        "source_sha256": digest(source.read_text(encoding="utf-8")),
        "requirements": REQUIREMENTS,
        "requirements_sha256": digest(REQUIREMENTS),
        "specification_sha256": manifest["specification_sha256"], "context": manifest["context"],
    }


def plan_fixture(tmp_path, case, *, subnet_cidr="10.0.1.0/24", vpc_id="vpc-fixture"):
    plan = {
        "format_version": "1.2", "terraform_version": "1.9.8",
        "planned_values": {"root_module": {"resources": [
            {"address": "aws_vpc.test", "mode": "managed", "type": "aws_vpc",
             "values": {"id": "vpc-fixture", "cidr_block": "10.0.0.0/16"}},
            {"address": "aws_subnet.test", "mode": "managed", "type": "aws_subnet",
             "values": {"vpc_id": vpc_id, "cidr_block": subnet_cidr}},
        ]}},
    }
    plan_path = tmp_path / "plan.json"
    provenance_path = tmp_path / "provenance.json"
    atomic_json(plan_path, plan)
    provenance = {
        "schema_version": 1, "source_sha256": case["source_sha256"],
        "requirements_sha256": case["requirements_sha256"], "context": case["context"],
        "plan_sha256": file_digest(plan_path),
        "command": ["terraform", "plan", "-out=plan.out"],
        "configuration_files": {"main.tf": file_digest(Path(case["source"]))},
        "note": "Synthetic fixture only.",
    }
    atomic_json(provenance_path, provenance)
    return plan_path, provenance_path


def test_draft_policy_requires_explicit_opt_in_and_matching_requirements(tmp_path):
    case = case_fixture(tmp_path)
    with pytest.raises(ValueError, match="not independently approved"):
        load_policy(case, POLICY, False)
    manifest, _ = load_policy(case, POLICY, True)
    assert manifest["review"]["status"] == "draft"
    case["requirements_sha256"] = "0" * 64
    with pytest.raises(ValueError, match="does not match"):
        load_policy(case, POLICY, True)


@pytest.mark.parametrize("value", [
    {}, {"errors": [{"message": "failure"}]}, {"result": []},
    {"result": [{"expressions": [{"value": {}}]}]},
    {"result": [{"expressions": [{"value": {"x": True}}]}]},
    {"result": [{"expressions": [{"value": {"x": "supported", "extra": "supported"}}]}]},
])
def test_undefined_errors_or_incomplete_findings_never_pass(value):
    with pytest.raises(ValueError):
        parse_findings(value, ["x"])


@pytest.mark.parametrize("field", ["plan_sha256", "source_sha256", "requirements_sha256", "context", "configuration_files"])
def test_mismatched_plan_provenance_never_starts_opa(tmp_path, monkeypatch, field):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case)
    value = json.loads(provenance.read_text())
    value[field] = {}
    atomic_json(provenance, value)
    monkeypatch.setattr(subprocess, "run", lambda *a, **k: pytest.fail("Must fail before OPA starts"))
    with pytest.raises(ValueError, match="provenance|configuration"):
        evaluate(case, POLICY, plan, provenance, opa=OPA, allow_draft=True)


def test_prepare_preserves_source_and_deduplicates_shared_workflows(tmp_path, monkeypatch):
    case = case_fixture(tmp_path)
    run = tmp_path / "run"
    candidate = run / "candidate"
    candidate.mkdir(parents=True)
    shutil.copyfile(case["source"], candidate / "main.tf")
    atomic_json(run / "requirements-review.json", {"requirements": REQUIREMENTS})
    condition = {"candidates": [str(candidate)], "generation_failed": False}
    trial = {
        "scenario_id": "NET-11", "model": "fixture", "target": "aws-terraform",
        "repetition": 1, "specification_sha256": case["specification_sha256"],
        "requirements_sha256": case["requirements_sha256"],
        "conditions": {"one_shot": condition, "tool_feedback": copy.deepcopy(condition)},
    }
    checkpoint = {
        "manifest": {
            "status": "completed", "output_directory": str(run), "trials": [trial], "schedule": [{}],
            "scenarios": {"NET-11": trial},
            "tool_versions": {"terraform": "1.9.8"},
            "target_definitions": {"aws-terraform": {"version": "5.70.0"}},
        },
        "calls": [{"directory": str(candidate), "status": "generated",
                   "model": "fixture", "template_sha256": case["source_sha256"]}],
    }
    monkeypatch.setattr("network_simulation.intent_evaluation.read_checkpoint", lambda _: checkpoint)
    before = (candidate / "main.tf").read_bytes()
    packet = prepare([run], ROOT / "experiments" / "intent-policies")
    assert packet["workflow_outcomes"] == 2
    assert packet["unique_supported_cases"] == 1
    assert packet["workflow_statuses"] == {"unapproved_policy": 2}
    assert packet["intent_evaluations"] == 0
    assert (candidate / "main.tf").read_bytes() == before
    trial["target"] = "azure-bicep"
    packet = prepare([run], ROOT / "experiments" / "intent-policies")
    assert packet["workflow_statuses"] == {"unsupported_target": 2}
    assert not packet["cases"]


@pytest.mark.skipif(not Path(OPA).is_file(), reason="OPA is required for real Rego integration checks.")
@pytest.mark.parametrize(("subnet", "vpc_id", "expected"), [
    ("10.0.1.0/24", "vpc-fixture", "supported"),
    ("192.168.1.0/24", "vpc-fixture", "contradicted"),
    ("10.0.1.0/24", None, "indeterminate"),
])
def test_real_opa_partial_checks_do_not_establish_whole_conformance(tmp_path, subnet, vpc_id, expected):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case, subnet_cidr=subnet, vpc_id=vpc_id)
    report = evaluate(case, POLICY, plan, provenance, opa=OPA, allow_draft=True)
    assert report["checks"]["subnet_containment"] == expected
    assert report["checked_obligations_assessment"] == expected
    assert report["overall_requirement_conformance"] == "not_established_partial_coverage"
    assert report["preliminary"] is True
    assert report["uncovered_obligations"]


@pytest.mark.skipif(not Path(OPA).is_file(), reason="OPA is required for real Rego integration checks.")
def test_absent_managed_context_is_indeterminate_not_vacuous_success(tmp_path):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case)
    value = json.loads(plan.read_text())
    value["planned_values"]["root_module"]["resources"] = []
    atomic_json(plan, value)
    metadata = json.loads(provenance.read_text())
    metadata["plan_sha256"] = file_digest(plan)
    atomic_json(provenance, metadata)
    report = evaluate(case, POLICY, plan, provenance, opa=OPA, allow_draft=True)
    assert set(report["checks"].values()) == {"indeterminate"}


@pytest.mark.skipif(not Path(OPA).is_file(), reason="OPA is required for real Rego integration checks.")
def test_policy_network_builtin_is_rejected_before_it_can_execute(tmp_path):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case)
    policy = tmp_path / "network.rego"
    policy.write_text(
        'package harness_intent\nimport rego.v1\n'
        'checks := http.send({"method": "GET", "url": "http://127.0.0.1:1"})\n',
        encoding="utf-8",
    )
    manifest = json.loads(POLICY.read_text())
    manifest.update(policy=policy.name, policy_sha256=file_digest(policy))
    path = tmp_path / "policy.json"
    atomic_json(path, manifest)
    with pytest.raises(RuntimeError, match="undefined function http.send"):
        evaluate(case, path, plan, provenance, opa=OPA, allow_draft=True)


@pytest.mark.skipif(not Path(OPA).is_file(), reason="OPA is required for real Rego integration checks.")
def test_cli_persists_a_preliminary_result_without_modifying_input(tmp_path):
    case = case_fixture(tmp_path)
    plan, provenance = plan_fixture(tmp_path, case)
    packet = tmp_path / "packet.json"
    atomic_json(packet, {"source_runs": [], "cases": [case]})
    before = {path: path.read_bytes() for path in (Path(case["source"]), plan, provenance, packet)}
    output = tmp_path / "result.json"
    assert main([
        "evaluate", "--packet", str(packet), "--case-id", case["case_id"],
        "--policy", str(POLICY), "--plan", str(plan), "--plan-provenance", str(provenance),
        "--opa", OPA, "--allow-draft", "--output", str(output),
    ]) == 0
    result = json.loads(output.read_text())
    assert result["checks"]["subnet_containment"] == "supported"
    assert result["overall_requirement_conformance"] == "not_established_partial_coverage"
    assert all(path.read_bytes() == value for path, value in before.items())


def test_cli_preserves_existing_reports(tmp_path):
    output = tmp_path / "existing.json"
    output.write_text("unchanged", encoding="utf-8")
    with pytest.raises(SystemExit) as error:
        main(["prepare", "--run", str(tmp_path), "--output", str(output)])
    assert error.value.code == 2
    assert output.read_text() == "unchanged"
