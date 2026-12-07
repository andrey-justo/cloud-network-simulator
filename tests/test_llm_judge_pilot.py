import copy
import json

import pytest
from test_llm_judgment import fixture

from network_simulation.copilot_client import CopilotGenerationClient
from network_simulation.llm_judge_pilot import (
    REQUEST_CREDIT_RESERVE,
    credit_accounting,
    load_assessment,
    load_pilot,
    main,
    prompt_parts,
    read_judgment_json,
    run_assessment,
    run_pilot,
    validate_judgment,
    write_judgment_json,
)
from network_simulation.llm_judgment import prepare_packet
from network_simulation.robustness import digest
from network_simulation.study_state import atomic_json


def pilot_fixture(tmp_path, **kwargs):
    kwargs.setdefault("pass_visible", True)
    run, _ = fixture(tmp_path, **kwargs)
    packet = prepare_packet([run], judge_model="unused-judge")
    folder = tmp_path / "packet"
    folder.mkdir()
    atomic_json(folder / "protocol.json", packet["protocol"])
    atomic_json(folder / "coordinator-index.json", packet["coordinator"])
    (folder / "requests.jsonl").write_text(
        "".join(json.dumps(request) + "\n" for request in packet["requests"]), encoding="utf-8",
    )
    return folder, load_pilot(folder, expected_strata=1)


def response_for(prompt):
    _, data = prompt_parts(prompt)
    lines = data["numbered_requirements"].splitlines()
    quote = lines[2].split("| ", 1)[1]
    source = data["numbered_source"].splitlines()[0].split("| ", 1)[1]
    return {
        "requirement_findings": [{
            "requirement_quote": quote, "requirement_lines": [3],
            "atomic_check": "Synthetic fixture check", "assessment": "supported",
            "source_evidence": [{"start_line": 1, "end_line": 1, "quote": source}],
            "reasoning": "Synthetic test only, not a real requirement judgment.", "assumptions": [],
        }],
        "overall_assessment": "supported", "overall_rationale": "Synthetic fixture.",
        "limitations": ["Other requirement lines are intentionally uncovered in this test."],
    }


class FakeJudge(CopilotGenerationClient):
    def __init__(self, *, failure=False, reported_model="unused-judge"):
        super().__init__(model="unused-judge", max_output_tokens=12000)
        self.calls = 0
        self.failure = failure
        self.reported_model = reported_model

    def __call__(self, prompt):
        self.calls += 1
        self.last_usage = {"input_tokens": 10, "output_tokens": 20}
        self.last_response_metadata = {"reported_models": [self.reported_model]}
        self.last_response = json.dumps(response_for(prompt))
        if self.failure:
            raise RuntimeError("Synthetic service failure after partial output")
        return self.last_response


def test_pilot_selects_first_pair_without_native_outcome_filtering(tmp_path):
    folder, _ = pilot_fixture(tmp_path)
    path = folder / "coordinator-index.json"
    coordinator = json.loads(path.read_text(encoding="utf-8"))
    first = coordinator["records"][0]
    second = copy.deepcopy(first)
    first["scenario_id"] = "first-in-frozen-order"
    first["conditions"]["one_shot"]["native_valid"] = False
    second["scenario_id"] = "later-native-pass"
    coordinator["records"].append(second)
    atomic_json(path, coordinator)
    pilot = load_pilot(folder, expected_strata=1)
    assert pilot["records"][0]["scenario_id"] == "first-in-frozen-order"
    assert pilot["budget"]["workflow_outcomes"] == 2
    assert pilot["budget"]["maximum_requests"] == 1


def test_validated_response_reports_uncited_lines_without_claiming_completeness(tmp_path):
    _, pilot = pilot_fixture(tmp_path)
    prompt = pilot["requests"][0]["prompt"]
    result = validate_judgment(json.dumps(response_for(prompt)), prompt)
    assert result["judgment"]["overall_assessment"] == "supported"
    assert result["uncited_requirement_lines"]
    assert "do not establish semantic correctness or completeness" in result["validation_scope"]


@pytest.mark.parametrize("change", ["quote", "range", "requirement", "no_evidence", "overall", "duplicate"])
def test_invalid_judgments_do_not_become_scores(tmp_path, change):
    _, pilot = pilot_fixture(tmp_path)
    prompt = pilot["requests"][0]["prompt"]
    response = response_for(prompt)
    finding = response["requirement_findings"][0]
    if change == "quote":
        finding["source_evidence"][0]["quote"] = "invented code"
    elif change == "range":
        finding["source_evidence"][0]["end_line"] = 100000
    elif change == "requirement":
        finding["requirement_quote"] = "invented requirement"
    elif change == "no_evidence":
        finding["source_evidence"] = []
    elif change == "overall":
        response["overall_assessment"] = "contradicted"
    raw = json.dumps(response)
    if change == "duplicate":
        raw = raw[:-1] + ', "overall_assessment": "supported"}'
    with pytest.raises(ValueError):
        validate_judgment(raw, prompt)


@pytest.mark.parametrize("mode", ["valid", "service_failure", "unverified_model"])
def test_executor_preserves_raw_output_usage_unknowns_and_shared_attribution(tmp_path, mode):
    packet, pilot = pilot_fixture(tmp_path)
    frozen = {path: path.read_bytes() for path in packet.iterdir()}
    client = FakeJudge(
        failure=mode == "service_failure",
        reported_model="different-model" if mode == "unverified_model" else "unused-judge",
    )
    output = tmp_path / "pilot"
    summary = run_pilot(pilot, output, client)
    assert client.calls == summary["unique_requests_attempted"] == 1
    assert (output / "request-001" / "response.txt").read_text(encoding="utf-8") == client.last_response
    result = json.loads((output / "request-001" / "result.json").read_text(encoding="utf-8"))
    assert result["response_sha256"] == digest(client.last_response)
    assert summary["unique_usage"]["observed_input_tokens"] == 10
    expected = "validated_response" if mode == "valid" else mode
    assert result["status"] == expected
    for arm in summary["conditions"].values():
        assert arm["judge_outcomes"] == {"supported" if mode == "valid" else mode: 1}
    if mode != "valid":
        assert result["assessment"] is None
    assert {path: path.read_bytes() for path in packet.iterdir()} == frozen
    with pytest.raises(ValueError, match="new pilot output"):
        run_pilot(pilot, output, client)
    assert client.calls == 1


def test_modified_prompts_are_rejected_before_execution(tmp_path):
    folder, _ = pilot_fixture(tmp_path)
    path = folder / "requests.jsonl"
    request = json.loads(path.read_text(encoding="utf-8"))
    request["prompt"] += "changed prompt"
    path.write_text(json.dumps(request) + "\n", encoding="utf-8")
    with pytest.raises(ValueError, match="modified frozen"):
        load_pilot(folder, expected_strata=1)


def test_full_corpus_retains_later_pairs_shared_artifacts_and_unreviewable_outcomes(tmp_path):
    packet, _ = pilot_fixture(tmp_path)
    path = packet / "coordinator-index.json"
    coordinator = json.loads(path.read_text(encoding="utf-8"))
    shared = copy.deepcopy(coordinator["records"][0])
    shared["scenario_id"] = "later-shared"
    failed = copy.deepcopy(shared)
    failed["scenario_id"] = "later-generation-failure"
    for condition in failed["conditions"].values():
        condition.update(case_id=None, native_valid=None, status="not_reviewable_generation_failure")
    coordinator["records"].extend([shared, failed])
    atomic_json(path, coordinator)
    protocol_path = packet / "protocol.json"
    protocol = json.loads(protocol_path.read_text(encoding="utf-8"))
    protocol["budget"].update(paired_units=3, workflow_outcomes=6, not_reviewable_workflow_outcomes=2)
    atomic_json(protocol_path, protocol)
    assert len(load_pilot(packet, expected_strata=1)["records"]) == 1
    assessment = load_assessment(packet, full_corpus=True, expected_strata=1)
    client = FakeJudge()
    before = {path: path.read_bytes() for path in packet.iterdir()}
    summary = run_assessment(assessment, tmp_path / "full", client)
    assert client.calls == 1
    assert len(assessment["records"]) == 3
    for arm in summary["conditions"].values():
        assert arm["judge_outcomes"] == {"supported": 2, "not_reviewable_generation_failure": 1}
    assert summary["strata"][0]["paired_units"] == 3
    assert {path: path.read_bytes() for path in packet.iterdir()} == before


@pytest.mark.parametrize("failure", [False, True])
def test_full_executor_persists_incremental_analysis_without_retrying_or_embedded_assessments(tmp_path, failure):
    generated = []

    def generate(_):
        source = f"param attempt int = {len(generated) + 1}\n"
        generated.append(source)
        return source

    packet, _ = pilot_fixture(tmp_path, pass_visible=False, client=generate)
    assessment = load_assessment(packet, full_corpus=True, expected_strata=1)
    assert len(assessment["requests"]) == 2
    output = tmp_path / "full"

    class ProgressJudge(FakeJudge):
        def __call__(self, prompt):
            state = json.loads((output / "assessment.json").read_text(encoding="utf-8"))
            analysis = json.loads((output / "analysis.json").read_text(encoding="utf-8"))
            assert state["progress"]["completed_requests"] == self.calls
            assert state["active_request"]["number"] == self.calls + 1
            assert analysis["progress"]["completed_requests"] == self.calls
            return super().__call__(prompt)

    client = ProgressJudge(failure=failure)
    summary = run_assessment(assessment, output, client)
    assert client.calls == 2
    expected = "service_failure" if failure else "validated_response"
    assert summary["unique_result_statuses"] == {expected: 2}
    state = json.loads((output / "assessment.json").read_text(encoding="utf-8"))
    analysis = json.loads((output / "analysis.json").read_text(encoding="utf-8"))
    assert state["active_request"] is None
    assert state["progress"]["completed_requests"] == 2
    assert state["progress"]["estimated_remaining_seconds"] == 0
    assert all("assessment" not in result for result in state["results"])
    result = json.loads((output / "request-001" / "result.json").read_text(encoding="utf-8"))
    assert ("assessment" in result) and (result["assessment"] is None) == failure
    assert analysis["status"] == ("completed_with_unusable_judgments" if failure else "completed")
    assert "Not performed" in analysis["semantic_spot_checks"]
    assert "full frozen corpus" in analysis["scope"]


def test_full_corpus_rejects_incomplete_coverage(tmp_path):
    packet, _ = pilot_fixture(tmp_path)
    path = packet / "protocol.json"
    protocol = json.loads(path.read_text(encoding="utf-8"))
    protocol["budget"]["paired_units"] += 1
    atomic_json(path, protocol)
    with pytest.raises(ValueError, match="coverage disagrees"):
        load_assessment(packet, full_corpus=True, expected_strata=1)


def test_full_cli_preview_never_discovers_or_calls_a_model(tmp_path, monkeypatch, capsys):
    packet, _ = pilot_fixture(tmp_path)
    loader = load_assessment

    def load(path, *, full_corpus):
        assert full_corpus is True
        return loader(path, full_corpus=full_corpus, expected_strata=1)

    def no_discovery():
        raise AssertionError("A preview must not contact the model service.")

    monkeypatch.setattr("network_simulation.llm_judge_pilot.load_assessment", load)
    monkeypatch.setattr(CopilotGenerationClient, "list_models", no_discovery)
    assert main(["--packet", str(packet), "--full-corpus"]) == 0
    preview = json.loads(capsys.readouterr().out)
    assert preview["generation_requests_sent"] == 0
    assert preview["maximum_requests"] == 1


PRICES = {"tokenPrices": {
    "batchSize": 1000000, "maxPromptTokens": 200000,
    "inputPrice": 300, "outputPrice": 1500,
    "longContext": {"inputPrice": 600, "outputPrice": 3000},
}}


def two_request_assessment(tmp_path):
    generated = []

    def generate(_):
        source = f"param attempt int = {len(generated) + 1}\n"
        generated.append(source)
        return source

    packet, _ = pilot_fixture(tmp_path, pass_visible=False, client=generate)
    assessment = load_assessment(packet, full_corpus=True, expected_strata=1)
    assert len(assessment["requests"]) == 2
    return assessment


def budget_judge():
    client = FakeJudge()
    client.max_ai_credits = REQUEST_CREDIT_RESERVE
    return client


@pytest.mark.parametrize("limit,expected_calls", [(999, 0), (1000, 1), (1000.02, 1)])
def test_credit_guard_stops_before_an_unfunded_request(tmp_path, limit, expected_calls):
    assessment = two_request_assessment(tmp_path)
    client = budget_judge()
    output = tmp_path / "budget"
    run_assessment(assessment, output, client, max_ai_credits=limit, billing=PRICES)
    assert client.calls == expected_calls
    state = json.loads((output / "assessment.json").read_text(encoding="utf-8"))
    assert state["status"] == "stopped_credit_budget"
    assert state["active_request"] is None
    assert state["credit_budget"]["estimated_uncached_ai_credits"] == pytest.approx(0.033 * expected_calls)
    assert not (output / f"request-{expected_calls + 1:03d}").exists()


def test_credit_estimate_uses_long_context_and_reserves_unknown_usage():
    result = credit_accounting([
        {"usage": {"input_tokens": 250000, "output_tokens": 10000}},
        {"usage": None},
    ], 30000, PRICES)
    assert result["estimated_uncached_ai_credits"] == 180
    assert result["unknown_usage_reserve_ai_credits"] == 1000
    assert result["accounted_ai_credits"] == 1180


@pytest.mark.parametrize("interrupted", [False, True])
def test_explicit_continuation_retains_results_and_never_retries_prior_requests(tmp_path, interrupted):
    assessment = two_request_assessment(tmp_path)
    source = tmp_path / "stopped"
    first_client = budget_judge()
    run_assessment(assessment, source, first_client, max_ai_credits=1000, billing=PRICES)
    assert first_client.calls == 1
    if interrupted:
        state_path = source / "assessment.json"
        state = json.loads(state_path.read_text(encoding="utf-8"))
        state.update(status="stopped_for_budget_verification", active_request={
            "number": 1, "case_id": assessment["requests"][0]["case_id"],
        })
        atomic_json(state_path, state)
        result_path = source / "request-001" / "result.json"
        result = json.loads(result_path.read_text(encoding="utf-8"))
        result.update(status="started", usage=None, assessment=None, response_sha256=None)
        atomic_json(result_path, result)
    frozen = {path: path.read_bytes() for path in source.rglob("*") if path.is_file()}
    client = budget_judge()
    output = tmp_path / "continued"
    summary = run_assessment(
        assessment, output, client, max_ai_credits=30000, billing=PRICES, continue_from=source,
    )
    assert client.calls == 1
    assert summary["unique_requests_attempted"] == 2
    assert summary["unique_result_statuses"] == (
        {"interrupted_unknown": 1, "validated_response": 1}
        if interrupted else {"validated_response": 2}
    )
    state = json.loads((output / "assessment.json").read_text(encoding="utf-8"))
    assert state["progress"]["processed_requests"] == 2
    assert state["progress"]["completed_requests"] == (1 if interrupted else 2)
    assert state["credit_budget"]["accounted_ai_credits"] == pytest.approx(
        1000.033 if interrupted else 0.066,
    )
    assert {path: path.read_bytes() for path in source.rglob("*") if path.is_file()} == frozen


def test_modified_continuation_response_is_rejected_before_spending(tmp_path):
    assessment = two_request_assessment(tmp_path)
    source = tmp_path / "stopped"
    run_assessment(assessment, source, budget_judge(), max_ai_credits=1000, billing=PRICES)
    (source / "request-001" / "response.txt").write_text("modified response", encoding="utf-8")
    client = budget_judge()
    with pytest.raises(ValueError, match="response hash mismatch"):
        run_assessment(
            assessment, tmp_path / "continued", client,
            max_ai_credits=30000, billing=PRICES, continue_from=source,
        )
    assert client.calls == 0


@pytest.mark.parametrize("winerror", [5, 32, 33, None])
def test_locked_judging_checkpoint_uses_recovery_without_hiding_other_errors(tmp_path, monkeypatch, caplog, winerror):
    path = tmp_path / "assessment.json"
    atomic_json(path, {"status": "stale"})

    def blocked(target, value):
        if target == path:
            error = PermissionError("Synthetic Windows replacement failure")
            error.winerror = winerror
            raise error
        atomic_json(target, value)

    monkeypatch.setattr("network_simulation.llm_judge_pilot.atomic_json", blocked)
    if winerror is None:
        with pytest.raises(PermissionError):
            write_judgment_json(path, {"status": "new"})
        assert read_judgment_json(path)["status"] == "stale"
    else:
        write_judgment_json(path, {"status": "new"})
        assert read_judgment_json(path)["status"] == "new"
        assert "complete state is durable" in caplog.text
        assert json.loads(path.read_text(encoding="utf-8"))["status"] == "stale"


def test_locked_state_results_and_reports_do_not_repeat_or_lose_judge_calls(tmp_path, monkeypatch):
    assessment = two_request_assessment(tmp_path)
    output = tmp_path / "locked"

    def blocked(target, value):
        if target.exists() and target.name in ("assessment.json", "result.json", "analysis.json", "summary.json"):
            error = PermissionError("Synthetic Windows replacement failure")
            error.winerror = 5
            raise error
        atomic_json(target, value)

    monkeypatch.setattr("network_simulation.llm_judge_pilot.atomic_json", blocked)
    client = budget_judge()
    summary = run_assessment(assessment, output, client, max_ai_credits=30000, billing=PRICES)
    assert client.calls == 2
    assert summary["unique_result_statuses"] == {"validated_response": 2}
    assert read_judgment_json(output / "assessment.json")["status"] == "completed"
    assert read_judgment_json(output / "analysis.json")["status"] == "completed"
    assert read_judgment_json(output / "summary.json") == summary
    for number in (1, 2):
        assert read_judgment_json(output / f"request-{number:03d}" / "result.json")["status"] == "validated_response"
