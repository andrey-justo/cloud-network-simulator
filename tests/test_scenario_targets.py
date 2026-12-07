import json
import subprocess
from pathlib import Path

import pytest
import yaml

from network_simulation.configuration import POCConfig
from network_simulation.scenario_context import render_requirements
from network_simulation.scenario_targets import TARGETS, scenario_matrix
from network_simulation.study import ARMS, ControlledStudyRunner
from network_simulation.ui_worker import preview
from network_simulation.validation.terraform_validator import TerraformValidator

ROOT = Path(__file__).resolve().parents[1]
IDS = [f"NET-{number:02}" for number in range(11, 31)]
GCP_NETWORK_SOURCE = '''
resource "google_compute_network" "network" {
  name = "static-network"
  auto_create_subnetworks = false
}
resource "google_compute_subnetwork" "subnet" {
  name = "static-subnet"
  region = "us-central1"
  network = google_compute_network.network.id
  ip_cidr_range = "10.0.0.0/24"
  private_ip_google_access = true
  secondary_ip_range {
    range_name = "services"
    ip_cidr_range = "10.1.0.0/24"
  }
  secondary_ip_range {
    range_name = "pods"
    ip_cidr_range = "10.2.0.0/24"
  }
  log_config {
    aggregation_interval = "INTERVAL_5_SEC"
    flow_sampling = 0.5
    metadata = "INCLUDE_ALL_METADATA"
  }
}
resource "google_compute_firewall" "firewall" {
  name = "static-firewall"
  network = google_compute_network.network.name
  source_ranges = ["10.0.0.0/24"]
  allow {
    protocol = "tcp"
    ports = ["443"]
  }
  allow {
    protocol = "udp"
    ports = ["53"]
  }
}
resource "google_compute_router" "router" {
  name = "static-router"
  region = "us-central1"
  network = google_compute_network.network.id
  bgp {
    asn = 64514
    advertise_mode = "CUSTOM"
    advertised_ip_ranges { range = "10.0.0.0/24" }
  }
}
resource "google_compute_router_nat" "nat" {
  name = "static-nat"
  router = google_compute_router.router.name
  region = "us-central1"
  nat_ip_allocate_option = "AUTO_ONLY"
  source_subnetwork_ip_ranges_to_nat = "LIST_OF_SUBNETWORKS"
  subnetwork {
    name = google_compute_subnetwork.subnet.id
    source_ip_ranges_to_nat = ["ALL_IP_RANGES"]
  }
}
resource "google_dns_managed_zone" "zone" {
  name = "static-private-zone"
  dns_name = "internal.example."
  visibility = "private"
  private_visibility_config {
    networks { network_url = google_compute_network.network.id }
  }
}
'''


def runner(*, targets=None, **kwargs):
    config = POCConfig.load_yaml(str(ROOT / "configs" / "multicloud-static.yaml"))
    config.study.models = ["fixture"]
    config.validation.run_checkov = False
    if targets is not None:
        config.study.targets = targets
    return ControlledStudyRunner(workspace_dir=ROOT, config=config, **kwargs)


def test_all_thirty_human_requirements_profile_has_no_execution_blockers():
    config = POCConfig.load_yaml(str(ROOT / "configs" / "human-requirements-static.yaml"))
    study = ControlledStudyRunner(workspace_dir=ROOT, config=config)
    plan = study.plan([f"NET-{number:02}" for number in range(1, 31)])
    assert len(plan["scenarios"]) == 30
    assert len(plan["scenario_target_matrix"]) == 66
    assert len(plan["schedule"]) == 132
    assert len(plan["skipped_variants"]) == 24
    assert plan["execution_blockers"] == []
    assert plan["study"]["assessment_mode"] == "human_review"
    config.cloud.enabled = True
    with pytest.raises(ValueError, match="static-only"):
        study.plan(["NET-01"])


@pytest.mark.parametrize("target", list(TARGETS))
def test_each_target_can_record_unassessed_human_requirements(tmp_path, target, monkeypatch):
    study = runner(targets=[target], llm_clients={"fixture": lambda prompt: 'resource "fixture" "example" {}\n'})
    study.config.study.assessment_mode = "human_review"
    plan = study.plan(["NET-11"])
    key = "NET-11"
    study._visible = lambda candidate, scenario_id: {"syntax": {"status": "passed"}}
    result = study._trial({
        "scenario_id": key, "model": "fixture", "repetition": 1, "target": target, "arm_order": list(ARMS),
    }, plan["scenarios"][key], tmp_path)
    assert len(study.call_ledger) == 1
    assert all(value["accepted"] is None for value in result["conditions"].values())
    prompt = next(tmp_path.rglob("prompt.txt")).read_text()
    assert "supported_targets" not in prompt and "acceptance_criteria:" not in prompt
    assert "Requirements:\n- " in prompt


@pytest.mark.parametrize("scenario_id", IDS)
def test_high_level_scenarios_are_file_backed_without_resource_graphs(scenario_id):
    path = ROOT / "scenarios" / "specs" / f"{scenario_id}.yml"
    spec = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert spec["objective"] and spec["acceptance_criteria"]
    assert "resources" not in spec and "contract" not in spec
    if scenario_id in ("NET-28", "NET-29", "NET-30"):
        assert spec["scope"] == "provider_specific"
        assert spec["supported_targets"] and set(spec["supported_targets"]) <= TARGETS.keys()
    else:
        assert "supported_targets" not in spec
    plan = runner().plan([scenario_id])
    for variant in plan["scenarios"].values():
        assert variant["sources"][scenario_id] == path.read_text(encoding="utf-8")
        assert variant["specification"]["objective"] == spec["objective"]
        assert "contract" not in variant


def test_matrix_and_execution_guard_do_not_call_models_or_initialize_providers(
    tmp_path,
):
    called = []
    study = runner(llm_clients={"fixture": lambda prompt: called.append(prompt)})
    study.config.experiment.output_directory = str(tmp_path / "results")
    plan = study.plan(IDS)
    assert len(plan["scenarios"]) == 20
    assert len(plan["scenario_target_matrix"]) == 56
    assert len(plan["schedule"]) == 56
    assert len(plan["skipped_variants"]) == 4
    assert plan["execution_blockers"] == []
    assert plan["conditions"] == list(ARMS)
    assert called == []
    assert not (tmp_path / "results").exists()
    ui = preview(ROOT, {"operation": "new", "config": "configs/multicloud-static.yaml"})
    assert ui["execution_blockers"] == [] and ui["total"] == 112


def test_adding_a_yaml_spec_needs_no_python_catalog_change(tmp_path):
    directory = tmp_path / "scenarios" / "specs"
    directory.mkdir(parents=True)
    source = (ROOT / "scenarios" / "specs" / "NET-11.yml").read_text(encoding="utf-8")
    (directory / "NET-11.yml").write_text(source, encoding="utf-8")
    child = {
        "extends": "NET-11",
        "name": "An additional requirement",
        "objective": "Provide a new high-level requirement from YAML.",
        "family": "addressing",
    }
    (directory / "NET-31.yml").write_text(yaml.safe_dump(child), encoding="utf-8")
    config = POCConfig.load_yaml(str(ROOT / "configs" / "multicloud-static.yaml"))
    study = ControlledStudyRunner(workspace_dir=tmp_path, config=config)
    plan = study.plan(["NET-31"])
    assert len(plan["scenarios"]) == 1
    assert len(plan["scenario_target_matrix"]) == 3
    for scenario in plan["scenarios"].values():
        assert scenario["specification"]["objective"] == child["objective"]
        assert scenario["specification"]["acceptance_criteria"]
        assert set(scenario["sources"]) == {"NET-11", "NET-31"}


@pytest.mark.parametrize("target", list(TARGETS))
def test_generation_and_repair_prompts_never_include_private_contracts(
    tmp_path, target
):
    prompts = []
    responses = iter(['resource "fixture" "first" {}\n', 'resource "fixture" "repair" {}\n'])

    def client(prompt):
        prompts.append(prompt)
        return next(responses)

    study = runner(targets=[target], llm_clients={"fixture": client})
    plan = study.plan(["NET-11"])
    key = "NET-11"
    scenario = plan["scenarios"][key]
    scenario["private_metadata"] = {
        "private-oracle-sentinel": {"name": "do-not-reveal"}
    }
    study.config.study.max_iterations = 2
    study._visible = lambda candidate, scenario_id: {"syntax": {"status": "failed"}}
    job = {
        "scenario_id": key,
        "model": "fixture",
        "repetition": 1,
        "target": target,
        "arm_order": list(ARMS),
    }
    study._trial(job, scenario, tmp_path)
    assert len(prompts) == 2
    for prompt in prompts:
        assert "Any explanation must be a valid" in prompt
        assert "Do not include Markdown fences, standalone prose, plans, or tool-use announcements." in prompt
        assert scenario["specification"]["objective"] in prompt
        assert "private-oracle-sentinel" not in prompt
        assert "do-not-reveal" not in prompt
        assert "Benchmark requirements" not in prompt
        assert "exact finite contract" not in prompt


def test_legacy_prompt_also_keeps_the_oracle_private(tmp_path):
    prompts = []
    study = runner(
        llm_clients={"fixture": lambda prompt: prompts.append(prompt) or "param fixture string = 'candidate'\n"}
    )
    plan = study.plan(["NET-01"])
    scenario = plan["scenarios"]["NET-01"]
    scenario["private_marker"] = "do-not-reveal"
    study.config.study.max_iterations = 1
    study._visible = lambda candidate, scenario_id: {"syntax": {"status": "failed"}}
    study._trial(
        {
            "scenario_id": "NET-01",
            "model": "fixture",
            "repetition": 1,
            "arm_order": list(ARMS),
        },
        scenario,
        tmp_path,
    )
    assert len(prompts) == 1
    assert "do-not-reveal" not in prompts[0]
    assert "Benchmark requirements" not in prompts[0]


def test_neutral_intent_is_stored_once_and_crossed_with_cloud_iac_bindings():
    plan = runner(targets=list(TARGETS)).plan(["NET-11"])
    assert plan["scenario_layout"] == "independent-intent-target-matrix-v1"
    assert list(plan["scenarios"]) == ["NET-11"]
    scenario = plan["scenarios"]["NET-11"]
    assert scenario["scope"] == "portable"
    assert "target" not in scenario
    assert "supported_targets" not in scenario["specification"]
    assert {job["scenario_id"] for job in plan["schedule"]} == {"NET-11"}
    assert {job["target"] for job in plan["schedule"]} == set(TARGETS)
    assert {(item["cloud"], item["method"]) for item in plan["scenario_target_matrix"]} == {
        ("azure", "bicep"), ("azure", "terraform"), ("aws", "terraform"), ("gcp", "terraform"),
    }


def test_portable_profile_only_selects_neutral_intents_and_language_checks():
    config = POCConfig.load_yaml(str(ROOT / "configs" / "portable-static.yaml"))
    study = ControlledStudyRunner(workspace_dir=ROOT, config=config)
    plan = study.plan(config.experiment.main_scenarios)
    assert len(plan["scenarios"]) == 17
    assert len(plan["scenario_target_matrix"]) == 51
    assert len(plan["schedule"]) == 102
    assert plan["maximum_generation_requests"] == 510
    assert plan["skipped_variants"] == plan["execution_blockers"] == []
    assert all(scenario["scope"] == "portable" for scenario in plan["scenarios"].values())
    assert config.validation.run_checkov is config.validation.run_opa_policies is False
    assert config.validation.validate_bicep_syntax and config.validation.validate_terraform_syntax


def test_all_scenarios_compilation_profile_has_the_authorized_scope():
    config = POCConfig.load_yaml(str(ROOT / "configs" / "all-scenarios-compilation.yaml"))
    study = ControlledStudyRunner(workspace_dir=ROOT, config=config)
    plan = study.plan(config.experiment.main_scenarios)
    assert len(plan["scenarios"]) == 30
    assert len(plan["scenario_target_matrix"]) == 66
    assert len(plan["schedule"]) == 132
    assert plan["maximum_generation_requests"] == 660
    assert plan["execution_blockers"] == []
    assert plan["study"]["models"] == ["gpt-5.3-codex", "gpt-6.1-sol"]
    assert plan["study"]["assessment_mode"] == "human_review"
    assert config.validation.run_checkov is config.validation.run_opa_policies is False
    assert config.validation.validate_bicep_syntax and config.validation.validate_terraform_syntax
    assert config.cloud.enabled is False


def test_changing_targets_does_not_change_or_duplicate_the_scenario():
    study = runner()
    all_targets = study.plan(["NET-11"])
    study.config.study.targets = ["aws-terraform"]
    aws_only = study.plan(["NET-11"])
    assert all_targets["scenarios"] == aws_only["scenarios"]
    assert len(aws_only["schedule"]) == 1
    assert aws_only["scenarios"]["NET-11"]["requirements_sha256"]


def test_new_provider_binding_reuses_unchanged_neutral_yaml(monkeypatch):
    source = (ROOT / "scenarios" / "specs" / "NET-11.yml").read_bytes()
    monkeypatch.setitem(TARGETS, "fixture-terraform", {
        "cloud": "fixture", "language": "terraform", "file": "main.tf",
        "provider": "fixture", "version": "1.0.0",
    })
    study = runner()
    study.config.study.targets = ["fixture-terraform"]
    plan = study.plan(["NET-11"])
    assert plan["schedule"][0]["scenario_id"] == "NET-11"
    assert plan["schedule"][0]["target"] == "fixture-terraform"
    assert (ROOT / "scenarios" / "specs" / "NET-11.yml").read_bytes() == source
    assert plan["scenarios"]["NET-11"]["sources"]["NET-11"] == source.decode().replace("\r\n", "\n")


def test_portable_scenarios_cannot_reintroduce_target_allowlists():
    spec = yaml.safe_load((ROOT / "scenarios" / "specs" / "NET-11.yml").read_text())
    spec["supported_targets"] = ["azure-bicep"]
    with pytest.raises(ValueError, match="portable scenarios must not declare"):
        scenario_matrix("NET-11", spec, {}, ["azure-bicep"])


def test_provider_specific_requirements_are_not_silently_generalized():
    study = runner()
    plan = study.plan(["NET-01", "NET-28", "NET-29", "NET-30"])
    assert len(plan["scenario_target_matrix"]) == 6
    assert len(plan["skipped_variants"]) == 6
    assert all(scenario["scope"] == "provider_specific" for scenario in plan["scenarios"].values())
    assert "AWS" in plan["scenarios"]["NET-30"]["specification"]["objective"]
    study.config.study.targets = ["aws-terraform"]
    aws = study.plan(["NET-01", "NET-11", "NET-28", "NET-30"])
    assert set(aws["scenarios"]) == {"NET-11", "NET-30"}
    assert {item["intent"] for item in aws["skipped_variants"]} == {"NET-01", "NET-28"}


def test_inherited_specialized_requirements_keep_their_scope(tmp_path):
    directory = tmp_path / "scenarios" / "specs"
    directory.mkdir(parents=True)
    original = (ROOT / "scenarios" / "specs" / "NET-28.yml").read_text(encoding="utf-8")
    (directory / "NET-28.yml").write_text(original, encoding="utf-8")
    (directory / "NET-31.yml").write_text(yaml.safe_dump({
        "extends": "NET-28", "name": "Additional dual-stack constraint",
        "objective": "Retain the inherited specialized addressing requirements.",
    }), encoding="utf-8")
    config = POCConfig.load_yaml(str(ROOT / "configs" / "multicloud-static.yaml"))
    plan = ControlledStudyRunner(workspace_dir=tmp_path, config=config).plan(["NET-31"])
    assert plan["scenarios"]["NET-31"]["scope"] == "provider_specific"
    assert {item["target"] for item in plan["scenario_target_matrix"]} == {"azure-bicep", "azure-terraform"}
    assert plan["skipped_variants"][0]["target"] == "aws-terraform"


def test_complete_mocked_matrix_reuses_identical_requirements_and_stratifies_results(tmp_path, monkeypatch):
    from network_simulation.study_state import read_checkpoint

    prompts = []
    study = runner(targets=list(TARGETS), llm_clients={"fixture": lambda prompt: prompts.append(prompt) or 'resource "fixture" "example" {}\n'})
    study.config.study.assessment_mode = "human_review"
    study.config.experiment.output_directory = str(tmp_path / "results")
    monkeypatch.setattr(study.validator, "_preflight_errors", lambda: [])
    monkeypatch.setattr(study.validator, "_tool_versions", lambda: {})
    monkeypatch.setattr(study.terraform, "preflight", lambda targets, **kwargs: [])
    observed = []

    def visible(candidate, scenario_id):
        target = candidate["target"]
        assert scenario_id == "NET-11"
        assert (Path(candidate["directory"]) / TARGETS[target]["file"]).is_file()
        observed.append(target)
        compiler = "bicep" if target == "azure-bicep" else "terraform"
        return {compiler: {"status": "passed"}}

    study._visible = visible
    result = study.run(["NET-11"])
    assert result["status"] == "completed"
    assert len(result["scenarios"]) == 1
    assert len(result["trials"]) == len(study.call_ledger) == 4
    assert set(observed) == set(TARGETS)
    assert len({prompt.split("\nScenario:\n", 1)[1] for prompt in prompts}) == 1
    expected = render_requirements(result["scenarios"]["NET-11"]["specification"])
    assert all(prompt.endswith(expected) for prompt in prompts)
    assert {trial["requirements_sha256"] for trial in result["trials"]} == {result["scenarios"]["NET-11"]["requirements_sha256"]}
    assert set(result["summary"]["targets"]) == set(TARGETS)
    assert all(summary["models"]["fixture"]["conditions"]["one_shot"]["trials"] == 1 for summary in result["summary"]["targets"].values())
    directory = Path(result["output_directory"])
    assert [path.name for path in (directory / "specifications").iterdir()] == ["NET-11"]
    assert study.run(["NET-11"], resume_from=directory)["trials"] == result["trials"]
    checkpoint = read_checkpoint(directory)
    wrong_target = next(target for target in TARGETS if target != checkpoint["manifest"]["trials"][0]["target"])
    checkpoint["manifest"]["trials"][0]["target"] = wrong_target
    (directory / "checkpoint.json").write_text(json.dumps(checkpoint), encoding="utf-8")
    with pytest.raises(ValueError, match="complete prefix"):
        read_checkpoint(directory)


@pytest.mark.parametrize(
    "bad", [[], ["unknown"], [{}], ["aws-terraform", "aws-terraform"]]
)
def test_target_metadata_is_validated(bad):
    spec = {"scope": "provider_specific", "supported_targets": bad}
    with pytest.raises(ValueError, match="supported_targets"):
        scenario_matrix("NET-11", spec, {}, ["aws-terraform"])


def test_resource_graph_specs_and_path_like_ids_are_rejected():
    spec = yaml.safe_load(
        (ROOT / "scenarios" / "specs" / "NET-11.yml").read_text(encoding="utf-8")
    )
    spec["resources"] = {"prescribed": {}}
    with pytest.raises(ValueError, match="resource graph"):
        scenario_matrix("NET-11", spec, {}, ["aws-terraform"])
    with pytest.raises(ValueError, match="NET-XX"):
        runner().plan(["../config"])
    with pytest.raises(ValueError, match="NET-XX"):
        runner().plan(["CASE-01"])


@pytest.mark.parametrize(
    "block",
    [
        'module "untrusted" { source = "example.com/module" }',
        'data "external" "run" { program = ["powershell"] }',
        'resource "aws_vpc" "network" { cidr_block = "10.0.0.0/16"\n provisioner "local-exec" { command = "echo forbidden" } }',
        'provider "external" {}',
    ],
)
def test_terraform_passes_previously_restricted_inputs_to_native_cli(tmp_path, native_terraform, block):
    source = tmp_path / "main.tf"
    source.write_text(block, encoding="utf-8")
    validator, directory = native_terraform
    assert validator.validate(source, "aws-terraform")["status"] == "passed"
    assert (directory / "main.tf").read_bytes() == source.read_bytes()


def test_terraform_environment_is_isolated(monkeypatch, tmp_path):
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "not-a-real-secret")
    monkeypatch.setenv("ARM_CLIENT_SECRET", "not-a-real-secret")
    monkeypatch.setenv("TF_CLI_ARGS", "apply -auto-approve")
    monkeypatch.setenv("GOOGLE_APPLICATION_CREDENTIALS", "not-a-real-credential-path")
    monkeypatch.setenv("GOOGLE_CREDENTIALS", "not-a-real-secret")
    monkeypatch.setenv("CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE", "not-a-real-credential-path")
    env = TerraformValidator(ROOT)._environment(tmp_path)
    assert (
        not {
            "AWS_SECRET_ACCESS_KEY", "ARM_CLIENT_SECRET", "TF_CLI_ARGS",
            "GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_CREDENTIALS",
            "CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE",
        } & env.keys()
    )


def test_gcp_profile_reuses_all_seventeen_neutral_requirements_without_other_targets():
    config = POCConfig.load_yaml(str(ROOT / "configs" / "gcp-compilation.yaml"))
    study = ControlledStudyRunner(workspace_dir=ROOT, config=config)
    plan = study.plan(config.experiment.main_scenarios)
    assert len(plan["scenarios"]) == len(plan["scenario_target_matrix"]) == 17
    assert len(plan["schedule"]) == 34
    assert plan["maximum_generation_requests"] == 170
    assert plan["execution_blockers"] == plan["skipped_variants"] == []
    assert set(plan["target_definitions"]) == {"gcp-terraform"}
    assert all(scenario["scope"] == "portable" for scenario in plan["scenarios"].values())
    assert config.validation.validate_terraform_syntax
    assert not config.validation.run_checkov and not config.validation.run_opa_policies
    assert config.cloud.enabled is False
    existing = runner().plan(config.experiment.main_scenarios)
    assert plan["scenarios"] == existing["scenarios"]
    all_scenarios = study.plan([f"NET-{number:02}" for number in range(1, 31)])
    assert len(all_scenarios["skipped_variants"]) == 13
    assert set(all_scenarios["scenarios"]) == set(plan["scenarios"])
    ui = preview(ROOT, {"operation": "new", "config": "configs/gcp-compilation.yaml"})
    assert ui["targets"] == ["gcp-terraform"] and ui["total"] == 34
    assert ui["implementation_count"] == ui["scenario_count"] == 17


def test_google_provider_configuration_and_prompts_are_pinned():
    config = TerraformValidator.provider_configuration("gcp-terraform")
    assert 'source = "hashicorp/google"' in config
    assert f'version = "{TARGETS["gcp-terraform"]["version"]}"' in config
    assert 'project = "iac-static-validation"' in config
    assert 'region = "us-central1"' in config
    assert 'region = "us-east-1"' not in config and "credentials" not in config
    prompt = ControlledStudyRunner._target_prompt("gcp-terraform")
    assert f'hashicorp/google {TARGETS["gcp-terraform"]["version"]}' in prompt
    assert "Google Cloud (GCP)" in prompt and "iac-static-validation" in prompt
    assert "google_compute_network" not in prompt


def test_google_nested_blocks_reach_native_cli_unchanged(tmp_path, native_terraform):
    source = tmp_path / "main.tf"
    source.write_text(GCP_NETWORK_SOURCE, encoding="utf-8")
    validator, directory = native_terraform
    assert validator.validate(source, "gcp-terraform")["status"] == "passed"
    assert (directory / "main.tf").read_bytes() == source.read_bytes()


@pytest.mark.parametrize("block", [
    'resource "aws_vpc" "wrong_cloud" { cidr_block = "10.0.0.0/16" }',
    'resource "google_compute_network" "unsafe" { name = "unsafe"\n provisioner "local-exec" { command = "echo forbidden" } }',
    'provider "google" { credentials = "untrusted" }',
])
def test_gcp_leaves_provider_and_provisioner_checks_to_native_cli(tmp_path, native_terraform, block):
    source = tmp_path / "main.tf"
    source.write_text(block, encoding="utf-8")
    validator, directory = native_terraform
    assert validator.validate(source, "gcp-terraform")["status"] == "passed"
    assert (directory / "main.tf").read_bytes() == source.read_bytes()


@pytest.mark.parametrize("scenario_id", [f"NET-{number:02}" for number in range(31, 61)])
def test_expanded_scenarios_are_human_requirements_reused_across_all_targets(scenario_id):
    path = ROOT / "scenarios" / "specs" / f"{scenario_id}.yml"
    spec = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert "supported_targets" not in spec
    assert not {"resources", "contract", "benchmark_contract", "extends"} & spec.keys()
    assert spec["name"] and spec["objective"] and len(spec["acceptance_criteria"]) >= 2
    study = runner(targets=list(TARGETS))
    combined = study.plan([scenario_id])
    assert len(combined["scenario_target_matrix"]) == 4
    assert combined["scenarios"][scenario_id]["scope"] == "portable"
    assert combined["scenarios"][scenario_id]["sources"][scenario_id] == path.read_text(encoding="utf-8")
    for target in TARGETS:
        study.config.study.targets = [target]
        single = study.plan([scenario_id])
        assert single["scenarios"] == combined["scenarios"]


@pytest.mark.parametrize("profile,definitions,pairs,trials,requests,skipped", [
    ("expanded-60-compilation.yaml", 60, 203, 406, 2030, 37),
    ("portable-47-compilation.yaml", 47, 188, 376, 1880, 0),
])
def test_expanded_four_target_profiles_have_exact_scope_and_no_execution_blockers(
    profile, definitions, pairs, trials, requests, skipped,
):
    config = POCConfig.load_yaml(str(ROOT / "configs" / profile))
    study = ControlledStudyRunner(workspace_dir=ROOT, config=config)
    plan = study.plan(config.experiment.main_scenarios)
    assert len(plan["scenarios"]) == definitions
    assert len(plan["scenario_target_matrix"]) == pairs
    assert len(plan["schedule"]) == trials
    assert plan["maximum_generation_requests"] == requests
    assert len(plan["skipped_variants"]) == skipped
    assert set(plan["target_definitions"]) == set(TARGETS)
    assert plan["execution_blockers"] == []
    assert not config.cloud.enabled and not config.validation.run_checkov and not config.validation.run_opa_policies
    assert config.validation.validate_bicep_syntax and config.validation.validate_terraform_syntax
    ui = preview(ROOT, {"operation": "new", "config": f"configs/{profile}"})
    assert ui["scenario_count"] == definitions and ui["implementation_count"] == pairs
    assert ui["total"] == trials and ui["workflows"] == 2 * trials
    assert ui["maximum_new_generation_requests"] == requests


def test_sixty_scenario_catalog_has_no_missing_or_duplicate_neutral_requirements():
    ids = [f"NET-{number:02}" for number in range(1, 61)]
    config = POCConfig.load_yaml(str(ROOT / "configs" / "expanded-60-compilation.yaml"))
    assert config.experiment.main_scenarios == ids
    plan = ControlledStudyRunner(workspace_dir=ROOT, config=config).plan(ids)
    neutral = [scenario for scenario in plan["scenarios"].values() if scenario["scope"] == "portable"]
    assert len(neutral) == 47
    assert len({scenario["requirements_sha256"] for scenario in neutral}) == 47
    assert all(plan["scenarios"][f"NET-{number:02}"]["family"] == "kubernetes" for number in range(31, 41))
    assert all(plan["scenarios"][f"NET-{number:02}"]["family"] == "hybrid" for number in range(41, 51))


@pytest.mark.parametrize("source,kind,name,block,count", [
    ('resource "azurerm_kubernetes_cluster" "cluster" {\n default_node_pool {\n name = "system"\n node_count = 1\n vm_size = "Standard_D2_v2"\n }\n identity {\n type = "SystemAssigned"\n }\n}', "azurerm_kubernetes_cluster", "cluster", "default_node_pool", 1),
    ('resource "aws_eks_cluster" "cluster" {\n vpc_config {\n subnet_ids = ["subnet-placeholder"]\n endpoint_private_access = true\n }\n}', "aws_eks_cluster", "cluster", "vpc_config", 1),
    ('resource "google_container_cluster" "cluster" {\n private_cluster_config {\n enable_private_nodes = true\n enable_private_endpoint = true\n }\n master_authorized_networks_config {\n cidr_blocks {\n cidr_block = "10.0.0.0/24"\n }\n }\n}', "google_container_cluster", "cluster", "private_cluster_config", 1),
    ('resource "google_compute_external_vpn_gateway" "peer" {\n interface {\n id = 0\n ip_address = "198.51.100.10"\n }\n interface {\n id = 1\n ip_address = "198.51.100.11"\n }\n}', "google_compute_external_vpn_gateway", "peer", "interface", 2),
    ('resource "azurerm_local_network_gateway" "peer" {\n bgp_settings {\n asn = 64520\n bgp_peering_address = "10.0.0.1"\n }\n}', "azurerm_local_network_gateway", "peer", "bgp_settings", 1),
])
def test_managed_kubernetes_and_hybrid_blocks_reach_native_cli(
    tmp_path, native_terraform, source, kind, name, block, count,
):
    candidate = tmp_path / "main.tf"
    candidate.write_text(source, encoding="utf-8")
    validator, directory = native_terraform
    target = {"azurerm": "azure-terraform", "aws": "aws-terraform", "google": "gcp-terraform"}[kind.split("_", 1)[0]]
    assert validator.validate(candidate, target)["status"] == "passed"
    assert (directory / "main.tf").read_bytes() == candidate.read_bytes()


@pytest.mark.parametrize("cloud,target", [
    ("azure", "azure-terraform"), ("aws", "aws-terraform"), ("gcp", "gcp-terraform"),
])
def test_managed_cluster_and_hybrid_fixtures_reach_native_cli(tmp_path, native_terraform, cloud, target):
    source = (ROOT / "tests" / "fixtures" / f"{cloud}-managed-hybrid.tf").read_text(encoding="utf-8")
    candidate = tmp_path / "main.tf"
    candidate.write_text(source, encoding="utf-8")
    validator, directory = native_terraform
    assert validator.validate(candidate, target)["status"] == "passed"
    assert (directory / "main.tf").read_bytes() == candidate.read_bytes()


@pytest.fixture
def native_terraform(tmp_path, monkeypatch):
    directory = tmp_path / "terraform"
    directory.mkdir()
    (directory / "providers.tf").write_text("// pinned configuration\n", encoding="utf-8")
    (directory / ".terraform.lock.hcl").write_text("// pinned lock\n", encoding="utf-8")
    validator = TerraformValidator(ROOT, executable="mocked-terraform")
    monkeypatch.setattr(validator, "prepare", lambda target: directory)

    def command(workspace, *arguments):
        assert workspace == directory
        assert arguments == ("validate", "-json", "-no-color")
        return subprocess.CompletedProcess(arguments, 0, json.dumps({"valid": True, "diagnostics": []}), "")

    monkeypatch.setattr(validator, "_command", command)
    return validator, directory


@pytest.mark.parametrize("valid", [True, False])
def test_terraform_retains_native_diagnostics_and_provider_evidence(tmp_path, native_terraform, monkeypatch, valid):
    validator, directory = native_terraform
    diagnostics = [{"severity": "warning" if valid else "error", "summary": "Native diagnostic"}]
    native = {"valid": valid, "diagnostics": diagnostics, "error_count": int(not valid)}
    monkeypatch.setattr(validator, "_command", lambda *args: subprocess.CompletedProcess(
        args, 0 if valid else 1, json.dumps(native), "native stderr",
    ))
    source = tmp_path / "main.tf"
    source.write_text("not interpreted by Python", encoding="utf-8")
    report = validator.validate(source, "aws-terraform")
    assert report["status"] == ("passed" if valid else "failed")
    assert all(report[key] == value for key, value in native.items())
    assert report["stderr"] == "native stderr"
    for filename in ("providers.tf", ".terraform.lock.hcl"):
        assert (tmp_path / filename).read_bytes() == (directory / filename).read_bytes()
    assert not (tmp_path / "template.json").exists()


@pytest.mark.parametrize("text,returncode", [
    ("not json", 1),
    ('{"valid": true}', 1),
    ('{"valid": false}', 2),
    ('{"valid": null}', 0),
])
def test_terraform_operational_failures_remain_explicit(tmp_path, native_terraform, monkeypatch, text, returncode):
    validator, _ = native_terraform
    monkeypatch.setattr(validator, "_command", lambda *args: subprocess.CompletedProcess(args, returncode, text, "failure"))
    source = tmp_path / "main.tf"
    source.write_text("", encoding="utf-8")
    with pytest.raises(RuntimeError):
        validator.validate(source, "aws-terraform")


@pytest.mark.parametrize("text,valid", [
    ('variable "names" {\n default = ["alpha", "beta"]\n}\nlocals { labels = { for name in var.names : name => upper(name) } }\noutput "labels" { value = local.labels }\n', True),
    ('output "broken" { value = local.missing }', False),
    ('this is not valid HCL {', False),
])
def test_real_terraform_validates_language_without_a_python_parser(tmp_path, native_terraform, monkeypatch, text, valid):
    validator, directory = native_terraform
    executable = TerraformValidator(ROOT).executable
    if not executable:
        pytest.skip("Terraform CLI is not installed.")
    validator.executable = executable
    monkeypatch.setattr(validator, "_command", TerraformValidator._command.__get__(validator))
    source = tmp_path / "main.tf"
    source.write_text(text, encoding="utf-8")
    report = validator.validate(source, "aws-terraform")
    assert report["valid"] is valid
    assert report["status"] == ("passed" if valid else "failed")
    assert (directory / "main.tf").read_bytes() == source.read_bytes()
    if not valid:
        assert report["diagnostics"]


@pytest.mark.parametrize("target", ["azure-terraform", "aws-terraform", "gcp-terraform"])
def test_terraform_prompts_do_not_restrict_language_constructs(target):
    prompt = ControlledStudyRunner._target_prompt(target)
    assert "Generate complete Terraform HCL" in prompt
    assert "terraform validate" in prompt
    assert "resource blocks" not in prompt
    assert "literal values" not in prompt
    assert "unsupported by the static validator" not in prompt
