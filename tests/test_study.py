import json
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import pytest

from network_simulation.configuration import POCConfig
from network_simulation.configuration.study import StudyConfig
from network_simulation.main import main
from network_simulation.study import ARMS, ControlledStudyRunner, summarize_trials

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize("pass_visible", [False, True])
def test_human_requirements_do_not_use_oracle_or_fabricate_acceptance(tmp_path, monkeypatch, pass_visible):
    from network_simulation.study_state import read_checkpoint

    runner, prompts = make_runner(tmp_path, pass_visible=pass_visible)
    runner.config.study.assessment_mode = "human_review"
    result = runner.run(["NET-01"])
    assert "retained_resource_groups" not in result
    for condition in result["trials"][0]["conditions"].values():
        assert "cloud" not in condition
        assert condition["accepted"] is None
        assert "structural_accepted" not in condition
        assert condition["requirement_assessment"]["status"] == "awaiting_human_review"
        assert condition["visible_checks_passed"] is pass_visible
        assert "structural_evaluations" not in condition
    assert "Requirements:\n- " in prompts[0]
    assert "acceptance_criteria:" not in prompts[0]
    assert "required_components:" not in prompts[0]
    assert "benchmark-" not in prompts[0]
    summary = result["summary"]["models"][runner.config.llm.model_name]
    for condition in summary["conditions"].values():
        assert condition["accepted"] is None
        assert condition["acceptance_rate"] is None
        assert "structural_acceptance_rate" not in condition
        assert condition["acceptance_unassessed"] == 1
    assert all(value["paired_risk_difference"] == 0 for value in summary["paired_comparisons"].values())
    directory = Path(result["output_directory"])
    assert read_checkpoint(directory)["manifest"]["trials"] == result["trials"]
    review = json.loads((directory / "trial-00001" / "requirements-review.json").read_text())
    assert review["status"] == "awaiting_human_review"
    assert runner.run(["NET-01"], resume_from=directory) == result
    checkpoint = json.loads((directory / "checkpoint.json").read_text())
    checkpoint["manifest"]["trials"][0]["conditions"]["one_shot"]["requirement_assessment"] = None
    (directory / "checkpoint.json").write_text(json.dumps(checkpoint))
    with pytest.raises(ValueError):
        read_checkpoint(directory)


def test_unique_usage_and_condition_attribution_keep_partial_observations(tmp_path):
    class Client:
        calls = 0
        last_usage = None

        def __call__(self, prompt):
            self.calls += 1
            self.last_usage = {"input_tokens": 10, "output_tokens": 5} if self.calls % 2 else None
            return "param fixture string = 'mocked candidate'\n"

    runner, _ = make_runner(tmp_path, client=Client())
    result = runner.run(["NET-01"])
    usage = result["summary"]["usage"]
    assert usage["unique_execution"]["input_tokens"] == 20
    assert usage["unique_execution"]["output_tokens"] == 10
    assert usage["unique_execution"]["known_requests"] == 2
    assert usage["unique_execution"]["unknown_requests"] == 1
    assert usage["unique_by_model"][runner.config.llm.model_name] == usage["unique_execution"]
    conditions = result["trials"][0]["conditions"]
    assert sum(value["usage_accounting"]["input_tokens"] for value in conditions.values()) == 30
    for arm in ("tool_feedback",):
        assert conditions[arm]["usage"] is None
        assert conditions[arm]["usage_accounting"]["known_requests"] == 2
        assert conditions[arm]["usage_accounting"]["unknown_requests"] == 1
        summary = usage["workflow_by_model_condition"][runner.config.llm.model_name][arm]
        assert summary["input_tokens"] == 20
        assert summary["mean_elapsed_seconds"] == conditions[arm]["elapsed_seconds"]


def test_resume_preserves_completed_pairs_and_archives_partial_generations(tmp_path, monkeypatch):
    runner, _prompts = make_runner(tmp_path, pass_visible=True, repetitions=2)
    original_trial = runner._trial
    attempts = 0

    def interrupt_second(job, scenario, directory):
        nonlocal attempts
        attempts += 1
        if attempts == 2:
            runner._generate(job["model"], "interrupted prompt", directory / "shared-initial")
            raise KeyboardInterrupt()
        return original_trial(job, scenario, directory)

    monkeypatch.setattr(runner, "_trial", interrupt_second)
    with pytest.raises(KeyboardInterrupt):
        runner.run(["NET-01"])
    directory = next((tmp_path / "results").glob("study-*"))
    before = json.loads((directory / "checkpoint.json").read_text())
    frozen = deepcopy(before["manifest"]["trials"][0])
    assert len(before["calls"]) == 1
    resumed, new_prompts = make_runner(tmp_path, pass_visible=True, repetitions=2)
    result = resumed.run(["NET-01"], resume_from=directory)
    assert result["status"] == "completed"
    assert len(new_prompts) == 1
    assert len(result["trials"]) == 2
    assert result["trials"][0] == frozen
    ledger = json.loads((directory / "calls.json").read_text())
    assert len(ledger) == 3
    assert sum(call.get("excluded_from_completed_trials", False) for call in ledger) == 1
    archive = Path(result["resume_history"][0]["archived_partial_trials"][0])
    assert (archive / "shared-initial" / "prompt.txt").read_text() == "interrupted prompt"
    assert result["maximum_generation_requests"] == 7
    assert result["physical_model_calls"] is None


def test_resume_completed_run_is_a_noop_and_lock_prevents_concurrent_access(tmp_path):
    from network_simulation.study_state import execution_lock

    runner, prompts = make_runner(tmp_path, pass_visible=True)
    result = runner.run(["NET-01"])
    directory = Path(result["output_directory"])
    checkpoint = (directory / "checkpoint.json").read_bytes()
    again = runner.run(["NET-01"], resume_from=directory)
    assert again == result
    assert len(prompts) == 1
    assert (directory / "checkpoint.json").read_bytes() == checkpoint
    with execution_lock(directory), pytest.raises(ValueError, match="already running"):
        runner.run(["NET-01"], resume_from=directory)


def test_resume_rejects_parameter_changes_and_legacy_runs(tmp_path):
    runner, _ = make_runner(tmp_path, pass_visible=True)
    result = runner.run(["NET-01"])
    directory = Path(result["output_directory"])
    runner.config.study.repetitions = 2
    with pytest.raises(ValueError, match="frozen study field changed"):
        runner.run(["NET-01"], resume_from=directory)
    (directory / "checkpoint.json").unlink()
    with pytest.raises(ValueError, match="Legacy runs"):
        runner.run(["NET-01"], resume_from=directory)


def test_resume_recovers_authoritative_checkpoint_and_unknown_inflight_attempt(tmp_path, monkeypatch):
    runner, _ = make_runner(tmp_path, pass_visible=True, repetitions=2)
    original = runner._trial
    calls = 0

    def interrupted(job, scenario, directory):
        nonlocal calls
        calls += 1
        if calls == 2:
            candidate = directory / "shared-initial"
            candidate.mkdir(parents=True)
            (candidate / "prompt.txt").write_text("unknown in-flight request")
            raise KeyboardInterrupt()
        return original(job, scenario, directory)

    monkeypatch.setattr(runner, "_trial", interrupted)
    with pytest.raises(KeyboardInterrupt):
        runner.run(["NET-01"])
    directory = next((tmp_path / "results").glob("study-*"))
    (directory / "manifest.json").write_text("{")
    (directory / "calls.json").write_text("{")
    resumed, _ = make_runner(tmp_path, pass_visible=True, repetitions=2)
    result = resumed.run(["NET-01"], resume_from=directory)
    assert result["unknown_interrupted_requests"] == 1
    assert result["generation_requests"] == 2
    assert result["maximum_generation_requests"] == 7


















def make_runner(
    tmp_path, *, pass_visible=False, client=None, repetitions=1
):
    config = POCConfig()
    config.study.repetitions = repetitions
    config.study.max_iterations = 3
    config.study.bootstrap_samples = 50
    config.validation.run_checkov = False
    config.validation.run_opa_policies = False
    config.experiment.output_directory = str(tmp_path / "results")
    prompts = []

    def fake_client(prompt):
        prompts.append(prompt)
        return "param fixture string = 'local mocked generation'\n"

    def compile_template(source, output):
        output.write_text(json.dumps({"resources": []}), encoding="utf-8")
        return {
            "status": "passed" if pass_visible else "failed",
            "diagnostic": "VISIBLE_DIAGNOSTIC",
        }

    runner = ControlledStudyRunner(
        workspace_dir=ROOT,
        config=config,
        llm_clients={config.llm.model_name: client or fake_client},
        bicep_compiler=SimpleNamespace(
            executable="mock-bicep", validate=compile_template
        ),
    )
    return runner, prompts


def test_paired_arms_share_initial_candidate_and_control_feedback_budget(tmp_path):
    runner, prompts = make_runner(tmp_path)
    result = runner.run(["NET-01"])
    assert result["status"] == "completed"
    assert result["physical_model_calls"] == 3
    assert len(prompts) == result["maximum_physical_model_calls"]
    trial = result["trials"][0]
    first_paths = {trial["conditions"][arm]["candidates"][0] for arm in ARMS}
    assert len(first_paths) == 1
    assert trial["conditions"]["one_shot"]["attempts"] == 1
    assert set(trial["conditions"]) == {"one_shot", "tool_feedback"}
    for arm in ("tool_feedback",):
        condition = trial["conditions"][arm]
        assert condition["attempts"] == 3
        assert condition["accepted"] is None
        assert condition["cost_usd"] is None
        for candidate in condition["candidates"][1:]:
            prompt = (Path(candidate) / "prompt.txt").read_text(encoding="utf-8")
            assert ("VISIBLE_DIAGNOSTIC" in prompt) is (arm == "tool_feedback")
            assert "criteria_passed" not in prompt
            assert "Current template:" in prompt
            assert "Scenario:" in prompt
    assert (
        result["summary"]["models"][runner.config.llm.model_name]["conditions"][
            "one_shot"
        ]["nonconverged"]
        == 1
    )


def test_visible_pass_stops_without_using_hidden_acceptance_for_repair(tmp_path):
    runner, prompts = make_runner(tmp_path, pass_visible=True)
    result = runner.run(["NET-01"])
    assert len(prompts) == 1
    assert all(
        condition["accepted"] is None and condition["visible_checks_passed"]
        for condition in result["trials"][0]["conditions"].values()
    )
    assert all(
        condition["acceptance_scope"] == "human_review_pending"
        for condition in result["trials"][0]["conditions"].values()
    )
    assert (
        len(list(Path(result["output_directory"]).rglob("structural-acceptance.json")))
        == 0
    )


def test_failures_remain_in_denominator_and_secrets_are_redacted(tmp_path):
    def broken(_):
        raise RuntimeError("request failed: test-secret")

    runner, _ = make_runner(tmp_path, client=broken)
    runner.config.llm.azure_api_key = "test-secret"
    result = runner.run(["NET-01"])
    assert result["status"] == "completed_with_operational_failures"
    assert result["physical_model_calls"] == 1
    for condition in result["trials"][0]["conditions"].values():
        assert condition["generation_failed"]
        assert not condition["accepted"]
    assert (
        "test-secret"
        not in (Path(result["output_directory"]) / "manifest.json").read_text()
    )
    assert "[REDACTED]" in (Path(result["output_directory"]) / "calls.json").read_text()


def test_token_accounting_and_model_specific_costs_include_shared_candidate_once_physically(
    tmp_path,
):
    class Client:
        def __init__(self):
            self.last_usage = {"input_tokens": 100, "output_tokens": 200}

        def __call__(self, prompt):
            return "param fixture string = 'generated'\n"

    runner, _ = make_runner(tmp_path, client=Client())
    runner.config.study.model_prices = {runner.config.llm.model_name: [2, 4]}
    result = runner.run(["NET-01"])
    assert len(runner.call_ledger) == 3
    assert sum(call["cost_usd"] for call in runner.call_ledger) == pytest.approx(0.003)
    conditions = result["trials"][0]["conditions"]
    assert conditions["one_shot"]["cost_usd"] == pytest.approx(0.001)
    assert conditions["tool_feedback"]["cost_usd"] == pytest.approx(0.003)
    assert conditions["tool_feedback"]["usage"]["input_tokens"] == 300


def test_repetitions_and_random_schedule_are_reproducible(tmp_path):
    runner, _ = make_runner(tmp_path, repetitions=3)
    first = runner.plan(["NET-01", "NET-02"])
    assert len(first["schedule"]) == 6
    assert runner.plan(["NET-01", "NET-02"])["schedule"] == first["schedule"]
    runner.config.study.random_seed += 1
    assert runner.plan(["NET-01", "NET-02"])["schedule"] != first["schedule"]
    assert first["paid_execution"] is False
    assert first["maximum_physical_model_calls"] == 18






def test_preflight_failure_never_generates(tmp_path):
    runner, prompts = make_runner(tmp_path)
    runner.validator.bicep_compiler.executable = None
    result = runner.run(["NET-01"])
    assert result["status"] == "blocked_preflight"
    assert prompts == []


@pytest.mark.parametrize(
    "setting,value",
    [
        ("repetitions", 0),
        ("max_iterations", True),
        ("bootstrap_samples", -1),
        ("model_prices", {"model": [-1, 2]}),
        ("models", ["same", "same"]),
        ("assessment_mode", "finite_contract"),
        ("input_usd_per_million", float("nan")),
    ],
)
def test_invalid_study_protocol_fails_before_execution(setting, value):
    config = StudyConfig()
    setattr(config, setting, value)
    with pytest.raises(ValueError):
        config.validate()


def test_cli_catalog_and_dry_run_do_not_create_clients_or_run_validators(
    monkeypatch, capsys
):
    monkeypatch.setattr(
        "network_simulation.configuration.llm.LLMConfig.create_client",
        lambda _: pytest.fail("No paid calls"),
    )
    assert main(["--workspace", str(ROOT), "--validate-catalog"]) == 0
    catalog = json.loads(capsys.readouterr().out)
    assert len(catalog["scenarios"]) == 29
    assert "NET-29" in catalog["scenarios"] and "NET-30" not in catalog["scenarios"]
    assert (
        main(
            [
                "--workspace",
                str(ROOT),
                "--config",
                "configs\\experiment.example.yaml",
                "--dry-run",
            ]
        )
        == 0
    )
    plan = json.loads(capsys.readouterr().out)
    assert len(plan["scenarios"]) == 10
    assert plan["cloud"]["enabled"] is False
    assert plan["paid_execution"] is False


def test_bootstrap_does_not_treat_related_scenarios_as_independent(tmp_path):
    runner, _ = make_runner(tmp_path, pass_visible=True)
    records = runner.run(["NET-01"])["trials"]
    records[0]["family"] = "three-tier"
    records.append({**records[0], "scenario_id": "NET-10"})
    summary = summarize_trials(records, seed=1, samples=20)
    comparisons = summary["models"][runner.config.llm.model_name]["paired_comparisons"]
    assert all(item["independent_families"] == 1 for item in comparisons.values())
    assert all(
        item["family_cluster_bootstrap_95_interval"] is None
        for item in comparisons.values()
    )
















def test_configuration_round_trips_model_prices(tmp_path):
    path = tmp_path / "study.yml"
    path.write_text(
        "study:\n  model_prices:\n    gpt-4o: [1.0, 2.0]\n"
        "cloud:\n  enabled: false\n",
        encoding="utf-8",
    )
    config = POCConfig.load_yaml(str(path))
    assert config.study.model_prices == {"gpt-4o": [1.0, 2.0]}
    assert config.cloud.enabled is False
    saved = tmp_path / "saved.yml"
    config.save_yaml(str(saved))
    assert (
        POCConfig.load_yaml(str(saved)).study.model_prices == config.study.model_prices
    )


def test_responses_usage_and_response_identity_are_recorded_and_reset(monkeypatch):
    import requests

    from network_simulation.azure_responses_client import AzureResponsesClient

    client = AzureResponsesClient(
        endpoint="https://example.test", model="gpt-4o", api_key="local-test"
    )
    monkeypatch.setattr(
        requests,
        "post",
        lambda *args, **kwargs: SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: {
                "id": "resp-local",
                "model": "gpt-4o-version",
                "status": "completed",
                "output_text": "// bicep",
                "usage": {"input_tokens": 20, "output_tokens": 30},
            },
        ),
    )
    assert client("local mocked prompt") == "// bicep"
    assert client.last_usage == {"input_tokens": 20, "output_tokens": 30}
    assert client.last_response_metadata["id"] == "resp-local"

    def timeout(*args, **kwargs):
        raise requests.Timeout("mock timeout")

    monkeypatch.setattr(requests, "post", timeout)
    with pytest.raises(requests.Timeout):
        client("another local prompt")
    assert client.last_usage is None
    assert client.last_response_metadata == {}


def test_removed_cloud_evaluation_is_rejected_before_credentials(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(
        "network_simulation.configuration.llm.LLMConfig.from_env",
        lambda: pytest.fail(
            "Authorization must be checked before credential/client setup"
        ),
    )
    path = tmp_path / "cloud.yaml"
    path.write_text("cloud:\n  enabled: true\n", encoding="utf-8")
    assert main(
            [
                "--workspace",
                str(ROOT),
                "--config",
                str(path),
                "--execute",
            ]
        ) == 2
    assert "removed" in capsys.readouterr().err


def test_root_legacy_live_mode_rejects_dry_run_instead_of_making_a_request():
    import subprocess
    import sys

    completed = subprocess.run(
        [sys.executable, str(ROOT / "main.py"), "--mode", "live", "--dry-run"],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert completed.returncode == 2
    assert "only valid with --mode study" in completed.stderr
