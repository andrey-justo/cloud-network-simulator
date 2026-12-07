import json
from pathlib import Path

import pytest
from test_study import make_runner

from network_simulation.llm_judgment import main, prepare_packet
from network_simulation.robustness import digest
from network_simulation.study_state import read_checkpoint, save_checkpoint


def fixture(tmp_path, **kwargs):
    runner, prompts = make_runner(tmp_path, **kwargs)
    manifest = runner.run(["NET-01"])
    return Path(manifest["output_directory"]), prompts


def test_packet_preserves_evidence_deduplicates_shared_outputs_and_withholds_metadata(tmp_path):
    run, prompts = fixture(tmp_path, pass_visible=True)
    before = {path: path.read_bytes() for path in run.rglob("*") if path.is_file()}
    calls = len(prompts)
    packet = prepare_packet([run], judge_model="unused-judge")
    assert packet["protocol"]["budget"]["paired_units"] == 1
    assert packet["protocol"]["budget"]["workflow_outcomes"] == 2
    assert packet["protocol"]["budget"]["maximum_judge_requests_without_retries"] == 1
    assert packet["protocol"]["budget"]["maximum_requested_output_tokens"] == 12000
    request, = packet["requests"]
    record, = packet["coordinator"]["records"]
    assert record["conditions"]["one_shot"]["case_id"] == record["conditions"]["tool_feedback"]["case_id"]
    assert request["prompt_sha256"] == digest(request["prompt"])
    data = json.loads(request["prompt"].split("\nInput data:\n")[1])
    assert set(data) == {"target_context", "numbered_requirements", "numbered_source"}
    for hidden in (record["model"], str(run), "one_shot", "tool_feedback", "visible_checks_passed"):
        assert hidden not in request["prompt"]
    assert "0001| " in data["numbered_source"]
    assert len(prompts) == calls
    assert {path: path.read_bytes() for path in run.rglob("*") if path.is_file()} == before


def test_final_rejected_revisions_are_included_but_intermediate_repairs_are_not(tmp_path):
    attempts = []

    def generate(_):
        source = f"param attempt int = {len(attempts) + 1}\n"
        attempts.append(source)
        return source

    run, _ = fixture(tmp_path, client=generate)
    packet = prepare_packet([run], judge_model="unused-judge")
    assert len(attempts) == 3
    assert len(packet["requests"]) == 2
    sources = {
        json.loads(request["prompt"].split("\nInput data:\n")[1])["numbered_source"]
        for request in packet["requests"]
    }
    assert sources == {"0001| param attempt int = 1", "0001| param attempt int = 3"}
    for condition in packet["coordinator"]["records"][0]["conditions"].values():
        assert condition["native_valid"] is False
        assert condition["status"] == "not_judged"


def test_generation_failures_remain_unreviewable_and_never_receive_a_score(tmp_path):
    def failed(_):
        raise RuntimeError("fixture generation failure")
    run, _ = fixture(tmp_path, client=failed)
    packet = prepare_packet([run], judge_model="unused-judge")
    assert packet["requests"] == []
    assert packet["protocol"]["budget"]["not_reviewable_workflow_outcomes"] == 2
    for condition in packet["coordinator"]["records"][0]["conditions"].values():
        assert condition["assessment"] is None
        assert condition["case_id"] is None
        assert condition["status"] == "not_reviewable_generation_failure"


@pytest.mark.parametrize("change", ["source", "requirements", "incomplete", "generator"])
def test_invalid_or_ineligible_inputs_fail_explicitly(tmp_path, change):
    run, _ = fixture(tmp_path)
    checkpoint = read_checkpoint(run)
    if change == "source":
        next(run.rglob("template.bicep")).write_text("changed source", encoding="utf-8")
    elif change == "requirements":
        path = next(run.rglob("requirements-review.json"))
        review = json.loads(path.read_text(encoding="utf-8"))
        review["requirements"] = "changed requirements"
        path.write_text(json.dumps(review), encoding="utf-8")
    elif change == "incomplete":
        checkpoint["manifest"]["status"] = "running"
        save_checkpoint(run, checkpoint["manifest"], checkpoint["calls"])
    judge = checkpoint["manifest"]["models"][0] if change == "generator" else "unused-judge"
    with pytest.raises(ValueError):
        prepare_packet([run], judge_model=judge)


def test_cli_writes_new_packet_only_and_refuses_overwrite_or_source_output(tmp_path):
    run, _ = fixture(tmp_path)
    output = tmp_path / "packet"
    args = ["--run", str(run), "--judge-model", "unused-judge", "--output", str(output)]
    assert main(args) == 0
    protocol = json.loads((output / "protocol.json").read_text(encoding="utf-8"))
    assert protocol["status"] == "prepared_not_executed"
    assert protocol["budget"]["generation_requests_sent"] == 0
    assert len((output / "requests.jsonl").read_text(encoding="utf-8").splitlines()) == 1
    with pytest.raises(SystemExit) as error:
        main(args)
    assert error.value.code == 2
    with pytest.raises(SystemExit) as error:
        main(args[:-1] + [str(run / "judge-output")])
    assert error.value.code == 2
