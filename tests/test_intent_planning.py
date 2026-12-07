import json
import subprocess
from pathlib import Path

import pytest
from test_intent_evaluation import POLICY, case_fixture

from network_simulation.intent_planning import (
    capture,
    export_batch,
    planning_environment,
    preflight,
    reusable_plan,
)
from network_simulation.robustness import digest
from network_simulation.secondary_metrics import file_digest
from network_simulation.study_state import atomic_json

pytest.importorskip("hcl2", reason="Install the intent extra for HCL preflight tests.")


@pytest.mark.parametrize("source", [
    'data "aws_availability_zones" "test" {}',
    'module "remote" { source = "example/network/aws" }',
    'provider "aws" { profile = "real-account" }',
    'terraform { backend "s3" {} }',
    'resource "external" "command" {}',
    'resource "aws_vpc" "test" { provisioner "local-exec" { command = "ignored" } }',
    'locals { secret = file("outside.txt") }',
])
def test_preflight_blocks_lookups_external_code_credentials_and_file_reads(source):
    assert preflight(source)


def test_preflight_accepts_pure_network_configuration_and_ignores_comments():
    assert not preflight(
        '# file("not executed")\nresource "aws_vpc" "test" { cidr_block = "10.0.0.0/16" }\n'
        'resource "aws_subnet" "test" {\n'
        'vpc_id = aws_vpc.test.id\ncidr_block = cidrsubnet(aws_vpc.test.cidr_block, 8, 0)\n}'
    )


def test_preview_does_not_invoke_terraform_or_create_plan_directories(tmp_path, monkeypatch):
    case = case_fixture(tmp_path)
    case["case_id"] = "a" * 64
    case["policy_manifest"] = str(POLICY)
    monkeypatch.setattr(subprocess, "run", lambda *a, **k: pytest.fail("No processes in preview"))
    plans = tmp_path / "plans"
    report = export_batch(
        {"cases": [case], "source_runs": []}, plans, "unused",
        execute=False, allow_draft=True,
    )
    assert report["status_counts"] == {"ready_for_authorized_plan": 1}
    assert not plans.exists()


def test_planning_environment_does_not_inherit_account_credentials_or_cli_overrides(tmp_path, monkeypatch):
    for key in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_PROFILE", "TF_CLI_ARGS", "TF_VAR_secret"):
        monkeypatch.setenv(key, "must-not-be-inherited")
    environment = planning_environment(tmp_path, tmp_path / "cache")
    assert not any(key in environment for key in (
        "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_PROFILE", "TF_CLI_ARGS", "TF_VAR_secret",
    ))
    assert environment["HOME"] == str(tmp_path / "home")
    assert Path(environment["AWS_SHARED_CREDENTIALS_FILE"]).read_text() == ""


def test_capture_records_genuine_command_sequence_and_never_applies(tmp_path, monkeypatch):
    case = case_fixture(tmp_path)
    executable = tmp_path / "terraform.exe"
    executable.write_bytes(b"synthetic executable fixture")
    directory = tmp_path / "capture"
    calls = []

    def fake_command(executable, arguments, directory, environment, timeout=180):
        calls.append(arguments)
        if arguments[0] == "init":
            (directory / ".terraform.lock.hcl").write_text("# synthetic lock\n")
            return subprocess.CompletedProcess(arguments, 0, "initialized", "")
        if arguments[0] == "version":
            info = {"terraform_version": "1.9.8", "provider_selections": {
                "registry.terraform.io/hashicorp/aws": "5.70.0",
            }}
            return subprocess.CompletedProcess(arguments, 0, json.dumps(info), "")
        if arguments[0] == "plan":
            (directory / "plan.out").write_bytes(b"synthetic plan fixture")
            return subprocess.CompletedProcess(arguments, 0, "planned", "")
        assert arguments == ["show", "-json", "plan.out"]
        return subprocess.CompletedProcess(arguments, 0, json.dumps({
            "terraform_version": "1.9.8", "format_version": "1.2",
            "planned_values": {"root_module": {}},
        }), "")

    monkeypatch.setattr("network_simulation.intent_planning.command", fake_command)
    result = capture(case, directory, tmp_path / "cache", str(executable))
    assert result["status"] == "plan_exported"
    assert [call[0] for call in calls] == ["init", "version", "plan", "show"]
    assert "-refresh=false" in calls[2] and "-input=false" in calls[2]
    provenance = json.loads((directory / "provenance.json").read_text())
    assert provenance["command"] == [str(executable), *calls[2]]
    assert (directory / "main.tf").read_bytes() == Path(case["source"]).read_bytes()
    assert digest((directory / "main.tf").read_text()) == case["source_sha256"]


def test_failed_planning_is_not_reported_as_exported(tmp_path, monkeypatch):
    case = case_fixture(tmp_path)
    calls = []

    def fake_command(executable, arguments, directory, environment, timeout=180):
        calls.append(arguments[0])
        if arguments[0] == "init":
            return subprocess.CompletedProcess(arguments, 0, "", "")
        if arguments[0] == "version":
            return subprocess.CompletedProcess(arguments, 0, json.dumps({
                "terraform_version": "1.9.8",
                "provider_selections": {"registry.terraform.io/hashicorp/aws": "5.70.0"},
            }), "")
        return subprocess.CompletedProcess(arguments, 1, "", "Unavailable provider value")

    monkeypatch.setattr("network_simulation.intent_planning.command", fake_command)
    directory = tmp_path / "capture"
    report = capture(case, directory, tmp_path / "cache", "unused")
    assert report["status"] == "plan_failed"
    assert calls == ["init", "version", "plan"]
    assert not (directory / "provenance.json").exists()


def test_expanded_preflight_accepts_pure_network_dns_and_vpn_expressions():
    assert not preflight(
        'variable "tags" { type = map(string) }\n'
        'locals { tags = merge({ Test = "fixture" }, var.tags) }\n'
        'resource "aws_vpn_connection" "test" { type = "ipsec.1" }\n'
        'resource "aws_route53_zone" "test" { name = "internal.example" }\n'
        'check "example" {\nassert {\ncondition = can(cidrnetmask("10.0.0.0/16"))\n'
        'error_message = "Invalid test CIDR"\n}\n}\n'
    )
    assert preflight('locals { value = templatefile("file.txt", {}) }')


def test_reuse_requires_unchanged_plan_binary_configuration_and_context(tmp_path, monkeypatch):
    from test_intent_evaluation import plan_fixture

    case = case_fixture(tmp_path)
    case.update(case_id="b" * 64, policy_manifest=str(POLICY))
    root = tmp_path / "existing"
    directory = root / case["case_id"]
    directory.mkdir(parents=True)
    plan, provenance_path = plan_fixture(directory, case)
    for name in ("main.tf", "providers.tf", ".terraform.lock.hcl"):
        (directory / name).write_bytes(Path(case["source"]).read_bytes() if name == "main.tf" else b"# fixture")
    (directory / "plan.out").write_bytes(b"synthetic plan binary")
    provenance = json.loads(provenance_path.read_text())
    provenance.update(
        configuration_files={name: file_digest(directory / name) for name in (
            "main.tf", "providers.tf", ".terraform.lock.hcl",
        )},
        plan_binary_sha256=file_digest(directory / "plan.out"),
        terraform_version_evidence={
            "terraform_version": "1.9.8",
            "provider_selections": {"registry.terraform.io/hashicorp/aws": "5.70.0"},
        },
    )
    atomic_json(provenance_path, provenance)
    atomic_json(directory / "capture-status.json", {"status": "plan_exported"})
    assert reusable_plan(case, root)["plan"] == str(plan)
    monkeypatch.setattr(subprocess, "run", lambda *a, **k: pytest.fail("Reuse must not invoke Terraform"))
    report = export_batch(
        {"cases": [case], "source_runs": []}, tmp_path / "new", "unused",
        execute=True, allow_draft=True, reuse_from=root,
    )
    assert report["status_counts"] == {"plan_reused": 1}
    assert json.loads((tmp_path / "new" / "batch-progress.json").read_text())["complete"]
    (directory / "plan.out").write_bytes(b"changed")
    with pytest.raises(ValueError, match="provenance"):
        reusable_plan(case, root)
