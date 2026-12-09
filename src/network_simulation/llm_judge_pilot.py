"""Preview or explicitly execute frozen pilot or full-corpus LLM judgments."""

from __future__ import annotations

import argparse
import hashlib
import json
import logging
import math
import shutil
import sys
import time
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from network_simulation.copilot_client import CopilotGenerationClient
from network_simulation.llm_judgment import PROTOCOL
from network_simulation.robustness import digest
from network_simulation.study_state import atomic_json, read_checkpoint

logger = logging.getLogger(__name__)
REQUEST_CREDIT_RESERVE = 1000.0


def file_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def judgment_checkpoint_path(path: Path) -> Path:
    candidates = ([path] if path.is_file() else []) + list(path.parent.glob(f"{path.stem}-recovery-*.json"))
    return max(candidates, key=lambda candidate: candidate.stat().st_mtime_ns) if candidates else path


def read_judgment_json(path: Path) -> dict[str, Any]:
    value = json.loads(judgment_checkpoint_path(path).read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise TypeError(f"Invalid judging checkpoint object: {path}")
    return value


def write_judgment_json(path: Path, value: Any) -> None:
    try:
        atomic_json(path, value)
    except PermissionError as error:
        if getattr(error, "winerror", None) not in (5, 32, 33):
            raise
        recovery = path.with_name(f"{path.stem}-recovery-{time.time_ns()}.json")
        atomic_json(recovery, value)
        logger.error(
            "Judging checkpoint replacement is blocked for %s; complete state is durable in %s. "
            "Execution continues; judging readers use the newest canonical or recovery file.",
            path, recovery,
        )


def prompt_parts(prompt: str) -> tuple[dict[str, Any], dict[str, Any]]:
    schema, data = prompt.split("\nResponse schema:\n", 1)[1].split("\nInput data:\n", 1)
    return json.loads(schema), json.loads(data)


def load_assessment(
    packet: Path, *, full_corpus: bool = False, expected_strata: int = 20,
) -> dict[str, Any]:
    protocol = json.loads((packet / "protocol.json").read_text(encoding="utf-8"))
    coordinator = json.loads((packet / "coordinator-index.json").read_text(encoding="utf-8"))
    if protocol["protocol"] != PROTOCOL or coordinator["protocol"] != PROTOCOL:
        raise ValueError("Unsupported prepared judging protocol.")
    if protocol["status"] != "prepared_not_executed":
        raise ValueError("Select an unmodified prepared packet.")
    models = {model for source in protocol["source_runs"] for model in source["models"]}
    if protocol["judge_model"] in models or protocol["judge_model"] == "auto":
        raise ValueError("An explicit judge outside the source generator set is required.")
    for source in protocol["source_runs"]:
        checkpoint = read_checkpoint(Path(source["run"]))
        if digest(json.dumps(checkpoint, sort_keys=True, ensure_ascii=False)) != source["checkpoint_sha256"]:
            raise ValueError("Source checkpoint changed since packet preparation.")
    selected = {}
    for record in coordinator["records"]:
        selected.setdefault((record["target"], record["model"]), record)
    if len(selected) != expected_strata:
        raise ValueError(f"Expected {expected_strata} target/generator strata, found {len(selected)}.")
    records = coordinator["records"] if full_corpus else list(selected.values())
    case_ids = {
        condition["case_id"]
        for record in records for condition in record["conditions"].values()
        if condition["case_id"] is not None
    }
    requests = {}
    seen = set()
    with (packet / "requests.jsonl").open(encoding="utf-8") as handle:
        for line in handle:
            request = json.loads(line)
            case_id = request["case_id"]
            if case_id in seen or digest(request["prompt"]) != request["prompt_sha256"]:
                raise ValueError("Duplicate or modified frozen judge prompt.")
            seen.add(case_id)
            if case_id in case_ids:
                prompt_parts(request["prompt"])
                requests[case_id] = request
    if set(requests) != case_ids or (full_corpus and seen != case_ids):
        raise ValueError("A selected workflow lacks a frozen judge prompt.")
    cap = protocol["budget"]["max_output_tokens_per_request"]
    maximum_requests = 1171 if full_corpus else 40
    if type(cap) is not int or not 1 <= cap <= 12000 or len(requests) > maximum_requests:
        raise ValueError(f"Assessment exceeds the authorized {maximum_requests}-request / 12,000-requested-output-token limits.")
    unreviewable = sum(
        condition["case_id"] is None
        for record in records for condition in record["conditions"].values()
    )
    if full_corpus and (
        len(records) != protocol["budget"]["paired_units"]
        or 2 * len(records) != protocol["budget"]["workflow_outcomes"]
        or len(requests) != protocol["budget"]["maximum_judge_requests_without_retries"]
        or unreviewable != protocol["budget"]["not_reviewable_workflow_outcomes"]
    ):
        raise ValueError("Full-corpus coverage disagrees with the frozen packet budget.")
    return {
        "protocol": "exploratory-static-llm-judge-full-v1" if full_corpus else "exploratory-static-llm-judge-pilot-v1",
        "full_corpus": full_corpus,
        "scope": (
            "Exploratory LLM opinions over the full frozen corpus, not independent human review or correctness rates. Shared artifacts reuse one judgment."
            if full_corpus else
            "Exploratory LLM opinions in a 20-stratum pilot, not independent human review, correctness rates, or corpus-wide estimates. Shared artifacts reuse one judgment."
        ),
        "source_packet": str(packet.resolve()),
        "source_packet_hashes": {
            name: file_hash(packet / name)
            for name in ("protocol.json", "coordinator-index.json", "requests.jsonl")
        },
        "source_runs": protocol["source_runs"],
        "judge_model": protocol["judge_model"],
        "selection": (
            "All pairs in the frozen coordinator, without outcome filtering. Both final workflow outputs retained. Fresh judgments, including pilot cases."
            if full_corpus else
            "First pair in frozen coordinator order per target/generator stratum, without outcome filtering. Both final workflow outputs retained."
        ),
        "records": records,
        "requests": [requests[key] for key in sorted(requests)],
        "budget": {
            "paired_units": len(records), "workflow_outcomes": 2 * len(records),
            "not_reviewable_workflow_outcomes": unreviewable,
            "maximum_requests": len(requests), "max_output_tokens_per_request": cap,
            "maximum_requested_output_tokens": len(requests) * cap,
            "input_tokens_and_monetary_cost": "Unknown before execution. The requested output allowance is not a demonstrated hard consumption or billing bound.",
        },
    }


def load_pilot(packet: Path, *, expected_strata: int = 20) -> dict[str, Any]:
    return load_assessment(packet, expected_strata=expected_strata)


def unnumber(text: str) -> list[str]:
    lines = []
    for number, line in enumerate(text.splitlines(), 1):
        prefix = f"{number:04d}| "
        if not line.startswith(prefix):
            raise ValueError("Malformed frozen line numbering.")
        lines.append(line[len(prefix):])
    return lines


def unique_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate response property: {key}")
        result[key] = value
    return result


def validate_judgment(response: str, prompt: str) -> dict[str, Any]:
    try:
        from jsonschema import Draft202012Validator
        from jsonschema.exceptions import ValidationError
    except ImportError as error:
        raise ValueError("Install judging dependencies: python -m pip install -e .[judge]") from error
    schema, data = prompt_parts(prompt)
    judgment = json.loads(response, object_pairs_hook=unique_keys)
    try:
        Draft202012Validator(schema).validate(judgment)
    except ValidationError as error:
        raise ValueError(f"Response schema violation at {list(error.absolute_path)}: {error.message}") from error
    requirements = unnumber(data["numbered_requirements"])
    source = unnumber(data["numbered_source"])
    cited = set()

    def normalized(value: str) -> str:
        return " ".join(value.split())

    for index, finding in enumerate(judgment["requirement_findings"], 1):
        numbers = finding["requirement_lines"]
        if any(number > len(requirements) for number in numbers):
            raise ValueError(f"Finding {index}: requirement line out of range.")
        quoted_lines = "\n".join(requirements[number - 1] for number in numbers)
        if not finding["requirement_quote"].strip() or normalized(finding["requirement_quote"]) not in normalized(quoted_lines):
            raise ValueError(f"Finding {index}: requirement quote does not match cited lines.")
        cited.update(numbers)
        if finding["assessment"] == "supported" and not finding["source_evidence"]:
            raise ValueError(f"Finding {index}: supported assessment has no source evidence.")
        for evidence in finding["source_evidence"]:
            start, end = evidence["start_line"], evidence["end_line"]
            if start > end or end > len(source):
                raise ValueError(f"Finding {index}: source line range is invalid.")
            if not evidence["quote"].strip() or normalized(evidence["quote"]) not in normalized("\n".join(source[start - 1:end])):
                raise ValueError(f"Finding {index}: source quote does not match cited lines.")
    statuses = {finding["assessment"] for finding in judgment["requirement_findings"]}
    overall = judgment["overall_assessment"]
    if overall == "supported" and statuses != {"supported"}:
        raise ValueError("Overall supported assessment conflicts with individual findings.")
    if overall == "contradicted" and "contradicted" not in statuses:
        raise ValueError("Overall contradicted assessment lacks a contradicted finding.")
    uncited = [
        {"line": number, "text": text}
        for number, text in enumerate(requirements, 1)
        if number > 1 and text.strip() and not text.rstrip().endswith(":") and number not in cited
    ]
    return {
        "judgment": judgment, "uncited_requirement_lines": uncited,
        "validation_scope": "JSON schema, whitespace-normalized evidence quotes/line ranges, and basic overall consistency only. Uncited requirement lines are coverage warnings. These checks do not establish semantic correctness or completeness.",
    }


def summarize(pilot: dict[str, Any], results: list[dict[str, Any]]) -> dict[str, Any]:
    by_id = {result["case_id"]: result for result in results}

    def outcome(condition: dict[str, Any]) -> str:
        if condition["case_id"] is None:
            return "not_reviewable_generation_failure"
        result = by_id.get(condition["case_id"])
        if result is None:
            return "not_attempted"
        if result["status"] != "validated_response":
            return result["status"]
        return result["assessment"]["judgment"]["overall_assessment"]

    def conditions_summary(records: list[dict[str, Any]]) -> dict[str, Any]:
        arms = {}
        for arm in ("one_shot", "tool_feedback"):
            conditions = [record["conditions"][arm] for record in records]
            arms[arm] = {
                "workflow_outcomes": len(conditions),
                "native_passes": sum(condition["native_valid"] is True for condition in conditions),
                "judge_outcomes": dict(Counter(outcome(condition) for condition in conditions)),
                "native_pass_and_judge_contradicted": sum(
                    condition["native_valid"] is True and outcome(condition) == "contradicted"
                    for condition in conditions
                ),
            }
        return arms

    strata: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for record in pilot["records"]:
        strata.setdefault((record["target"], record["model"]), []).append(record)
    known_usage = [result["usage"] for result in results if result["usage"] is not None]
    return {
        "scope": pilot["scope"],
        "unique_requests_attempted": len(results),
        "unique_result_statuses": dict(Counter(result["status"] for result in results)),
        "unique_judge_assessments": dict(Counter(
            result["assessment"]["judgment"]["overall_assessment"]
            for result in results if result["status"] == "validated_response"
        )),
        "judgments_with_uncited_requirement_lines": sum(
            bool(result["assessment"]["uncited_requirement_lines"])
            for result in results if result["status"] == "validated_response"
        ),
        "unique_usage": {
            "known_requests": len(known_usage), "unknown_requests": len(results) - len(known_usage),
            "observed_input_tokens": sum(usage["input_tokens"] for usage in known_usage),
            "observed_output_tokens": sum(usage["output_tokens"] for usage in known_usage),
        },
        "validation_errors": dict(Counter(
            result["error"] for result in results if result["status"] == "invalid_response"
        )),
        "conditions": conditions_summary(pilot["records"]),
        "strata": [
            {"target": target, "model": model, "paired_units": len(records),
             "conditions": conditions_summary(records)}
            for (target, model), records in sorted(strata.items())
        ],
        "paired_judge_transitions": dict(Counter(
            f"{outcome(record['conditions']['one_shot'])} -> {outcome(record['conditions']['tool_feedback'])}"
            for record in pilot["records"]
        )),
    }


def credit_accounting(
    results: list[dict[str, Any]], limit: float, billing: dict[str, Any],
) -> dict[str, Any]:
    if type(limit) not in (int, float) or not math.isfinite(limit) or limit <= 0:
        raise ValueError("The AI-credit limit must be finite and positive.")
    prices = billing["tokenPrices"]
    batch = prices["batchSize"]
    if type(batch) is not int or batch <= 0:
        raise ValueError("Invalid AI-credit pricing batch size.")
    for tier in [prices, *([prices["longContext"]] if "longContext" in prices else [])]:
        for key in ("inputPrice", "outputPrice"):
            rate = tier[key]
            if type(rate) not in (int, float) or not math.isfinite(rate) or rate < 0:
                raise ValueError("Invalid AI-credit token rate.")
    threshold = prices["maxPromptTokens"]
    if type(threshold) is not int or threshold <= 0:
        raise ValueError("Invalid model pricing context threshold.")
    estimated = 0.0
    unknown = 0
    for result in results:
        usage = result["usage"]
        if usage is None:
            unknown += 1
            continue
        if any(type(usage[key]) is not int or usage[key] < 0 for key in ("input_tokens", "output_tokens")):
            raise ValueError("Invalid token usage in AI-credit accounting.")
        tier = prices if usage["input_tokens"] <= threshold else prices["longContext"]
        estimated += (
            usage["input_tokens"] * tier["inputPrice"]
            + usage["output_tokens"] * tier["outputPrice"]
        ) / batch
    accounted = estimated + unknown * REQUEST_CREDIT_RESERVE
    return {
        "limit_ai_credits": limit,
        "estimated_uncached_ai_credits": estimated,
        "unknown_usage_requests": unknown,
        "unknown_usage_reserve_ai_credits": unknown * REQUEST_CREDIT_RESERVE,
        "accounted_ai_credits": accounted,
        "remaining_ai_credits": limit - accounted,
        "next_request_reserve_ai_credits": REQUEST_CREDIT_RESERVE,
        "can_start_next_request": accounted + REQUEST_CREDIT_RESERVE <= limit,
        "billing": billing,
        "scope": "Conservative uncached-token estimate plus 1,000 credits per unknown request. Stops before another 1,000-credit reservation would exceed the limit. SDK session limits and this post-paid estimate are not proven hard billing caps.",
    }


def continuation_results(pilot: dict[str, Any], source: Path) -> list[dict[str, Any]]:
    source = source.resolve()
    previous = json.loads((source / "selection.json").read_text(encoding="utf-8"))
    state = read_judgment_json(source / "assessment.json")
    if (
        previous["source_packet_hashes"] != pilot["source_packet_hashes"]
        or state["judge_model"] != pilot["judge_model"]
        or state["status"] not in (
            "stopped_for_budget_verification", "stopped_credit_budget", "stopped_checkpoint_failure",
        )
    ):
        raise ValueError("Continuation requires a stopped run of the identical frozen assessment.")
    count = state["attempted_requests"]
    if type(count) is not int or not 0 <= count <= len(pilot["requests"]):
        raise ValueError("Invalid continuation request count.")
    results = []
    for number, request in enumerate(pilot["requests"][:count], 1):
        folder = source / f"request-{number:03d}"
        result = read_judgment_json(folder / "result.json")
        prompt = (folder / "prompt.txt").read_text(encoding="utf-8")
        if (
            result["case_id"] != request["case_id"]
            or result["prompt_sha256"] != request["prompt_sha256"]
            or digest(prompt) != request["prompt_sha256"]
            or result["directory"] != folder.name
        ):
            raise ValueError("Continuation prompt or result provenance mismatch.")
        if result["status"] == "started":
            active = state["active_request"]
            if number != count or active is None or active["case_id"] != request["case_id"]:
                raise ValueError("Unexpected unfinished request in the continuation.")
            result.update(
                status="interrupted_unknown", usage=None, assessment=None,
                error="Interrupted before final response/usage. Retained as unknown; not retried.",
                response_metadata={}, response_sha256=None,
            )
        elif result["status"] not in (
            "validated_response", "invalid_response", "service_failure",
            "unverified_model", "interrupted_unknown",
        ):
            raise ValueError("Unsupported continuation result status.")
        elif result["response_sha256"] is not None:
            if digest((folder / "response.txt").read_text(encoding="utf-8")) != result["response_sha256"]:
                raise ValueError("Continuation response hash mismatch.")
        if result["status"] == "validated_response" and (
                result["response_metadata"]["reported_models"] != [pilot["judge_model"]]
                or validate_judgment((folder / "response.txt").read_text(encoding="utf-8"), prompt) != result["assessment"]
        ):
            raise ValueError("Continuation judgment provenance mismatch.")
        results.append(result)
    if {path.name for path in source.glob("request-*") if path.is_dir()} != {
        f"request-{number:03d}" for number in range(1, count + 1)
    }:
        raise ValueError("Untracked request directories prevent safe continuation.")
    return results


def write_full_analysis(
    output: Path, assessment: dict[str, Any], state: dict[str, Any], summary: dict[str, Any],
) -> None:
    write_judgment_json(output / "analysis.json", {
        "schema_version": 1,
        "assessment_kind": "automated_aggregation_of_exploratory_full_corpus_llm_judgments",
        "scope": summary["scope"],
        "status": state["status"],
        "judge": assessment["judge_model"],
        "coverage": assessment["budget"],
        "progress": state["progress"],
        "credit_budget": state.get("credit_budget"),
        "continuation": state.get("continuation"),
        "findings": summary,
        "semantic_spot_checks": "Not performed by this executor. Flagged cases require source and pinned-provider documentation checks, followed by expert review.",
        "limitations": [
            "Mechanical validation does not establish semantic correctness or completeness.",
            "The prior pilot exposed incorrect AWS and Azure judging rationales despite valid source citations.",
            "Native-pass/model-contradicted counts are review leads, not confirmed code defects.",
            "Unusable responses and generation failures remain explicit unknowns. No retries, substitutions, response repair, or reuse of pilot judgments.",
            "Requested output allowances are not demonstrated hard consumption or billing caps. Token usage is not monetary cost.",
            "No manuscript results, human-review records, original source runs, or prepared prompts are changed.",
        ],
    })


def run_assessment(
    pilot: dict[str, Any], output: Path, client: CopilotGenerationClient,
    *, max_ai_credits: float | None = None, billing: dict[str, Any] | None = None,
    continue_from: Path | None = None,
) -> dict[str, Any]:
    output = output.resolve()
    protected = [Path(pilot["source_packet"]), *(Path(source["run"]) for source in pilot["source_runs"])]
    if continue_from is not None:
        protected.append(continue_from)
    if output.exists() or any(output.is_relative_to(path.resolve()) for path in protected):
        raise ValueError("Choose a new pilot output directory outside source evidence and the prepared packet.")
    if client.model != pilot["judge_model"] or client.max_output_tokens != pilot["budget"]["max_output_tokens_per_request"]:
        raise ValueError("Judge configuration disagrees with the frozen assessment.")
    if (continue_from is not None or max_ai_credits is not None) and not pilot["full_corpus"]:
        raise ValueError("Credit-budgeted continuation requires full-corpus selection.")
    if continue_from is not None and max_ai_credits is None:
        raise ValueError("Continuation requires an explicit cumulative AI-credit limit.")
    results = continuation_results(pilot, continue_from) if continue_from is not None else []
    credits = None
    if max_ai_credits is not None:
        if billing is None or client.max_ai_credits != REQUEST_CREDIT_RESERVE:
            raise ValueError("Credit-budgeted execution requires pricing and the reserved SDK session limit.")
        credits = credit_accounting(results, max_ai_credits, billing)
    for request in pilot["requests"]:
        schema, _ = prompt_parts(request["prompt"])
        from jsonschema import Draft202012Validator

        Draft202012Validator.check_schema(schema)
    output.mkdir(parents=True, exist_ok=False)
    atomic_json(output / "selection.json", {key: value for key, value in pilot.items() if key != "requests"})
    full_corpus = pilot["full_corpus"]
    state_path = output / ("assessment.json" if full_corpus else "pilot.json")
    if continue_from is not None:
        for result in results:
            folder = output / result["directory"]
            shutil.copytree(continue_from / result["directory"], folder)
            write_judgment_json(folder / "result.json", result)
    started_run = time.monotonic()
    initial_count = len(results)
    interruptions = sum(result["status"] == "interrupted_unknown" for result in results)
    elapsed_before = sum(result.get("elapsed_seconds", 0) for result in results)
    state = {
        "protocol": pilot["protocol"], "judge_model": pilot["judge_model"],
        "created_at_utc": datetime.now(UTC).isoformat(), "status": "running",
        "budget": pilot["budget"], "attempted_requests": initial_count,
        "results": [{key: value for key, value in result.items() if key != "assessment"} for result in results],
        "credit_budget": credits,
        "continuation": (
            {"source": str(continue_from.resolve()), "retained_results": initial_count,
             "interrupted_unknown_requests": interruptions,
             "previous_state_file": str(judgment_checkpoint_path(continue_from / "assessment.json").resolve()),
             "previous_state_sha256": file_hash(judgment_checkpoint_path(continue_from / "assessment.json")),
             "policy": "Explicit continuation into a new directory. No previous request is retried. The credit limit includes prior requests and reserves for unknown usage."}
            if continue_from is not None else None
        ),
        "retry_policy": "No automatic retries, substitutions, response repair, or resume. Any further calls require separate authorization.",
        "active_request": None,
        "progress": {
            "completed_requests": initial_count - interruptions,
            "processed_requests": initial_count, "interrupted_requests": interruptions,
            "total_requests": len(pilot["requests"]),
            "elapsed_seconds": elapsed_before, "estimated_remaining_seconds": None,
        },
    }
    write_judgment_json(state_path, state)
    if full_corpus:
        atomic_json(output / "implementation-provenance.json", {
            "python": sys.version,
            "source_sha256": {
                name: file_hash(Path(__file__).with_name(name))
                for name in (
                    "llm_judge_pilot.py", "llm_judgment.py", "copilot_client.py",
                    "study_state.py", "robustness.py",
                )
            },
            "execution": "Explicit full-corpus execution, 1 fresh tool-free session per frozen request. No pilot judgment reuse or automatic retries.",
        })
        summary = summarize(pilot, results)
        write_judgment_json(output / "summary.json", summary)
        write_full_analysis(output, pilot, state, summary)
    for number, request in enumerate(pilot["requests"], 1):
        if number <= initial_count:
            continue
        if credits is not None and not credits["can_start_next_request"]:
            state["status"] = "stopped_credit_budget"
            logger.warning("Stopping before request %s: the next credit reservation exceeds the run limit.", number)
            break
        folder = output / f"request-{number:03d}"
        folder.mkdir()
        with (folder / "prompt.txt").open("x", encoding="utf-8", newline="\n") as handle:
            handle.write(request["prompt"])
        result = {
            "case_id": request["case_id"], "prompt_sha256": request["prompt_sha256"],
            "started_at_utc": datetime.now(UTC).isoformat(), "status": "started",
            "directory": folder.name, "assessment": None, "error": None,
        }
        state["attempted_requests"] = number
        state["active_request"] = {
            "number": number, "case_id": request["case_id"], "directory": folder.name,
            "started_at_utc": result["started_at_utc"],
        }
        write_judgment_json(folder / "result.json", result)
        write_judgment_json(state_path, state)
        started = time.monotonic()
        response = None
        try:
            response = client(request["prompt"])
        except (RuntimeError, ValueError, OSError) as error:
            response = client.last_response
            result.update(status="service_failure", error=f"{type(error).__name__}: {error}")
            logger.error("Judge request %s failed: %s", number, error)
        finally:
            result.update(
                completed_at_utc=datetime.now(UTC).isoformat(),
                elapsed_seconds=time.monotonic() - started,
                usage=client.last_usage, response_metadata=client.last_response_metadata,
                response_sha256=digest(response) if response is not None else None,
            )
            if response is not None:
                with (folder / "response.txt").open("x", encoding="utf-8", newline="\n") as handle:
                    handle.write(response)
        if result["status"] == "started":
            if client.last_response_metadata.get("reported_models") != [pilot["judge_model"]]:
                result.update(status="unverified_model", error="Reported model metadata does not confirm the requested judge.")
            else:
                try:
                    if response is None:
                        raise ValueError("Judge returned no response text.")
                    result["assessment"] = validate_judgment(response, request["prompt"])
                    result["status"] = "validated_response"
                except ValueError as error:
                    result.update(status="invalid_response", error=str(error))
            if result["error"]:
                logger.error("Judge request %s is not usable: %s", number, result["error"])
        write_judgment_json(folder / "result.json", result)
        results.append(result)
        state["results"].append(
            {key: value for key, value in result.items() if key != "assessment"}
            if full_corpus else result
        )
        state["active_request"] = None
        elapsed = time.monotonic() - started_run
        state["progress"].update(
            completed_requests=number - interruptions, processed_requests=number,
            elapsed_seconds=elapsed_before + elapsed,
            estimated_remaining_seconds=elapsed / (number - initial_count) * (len(pilot["requests"]) - number),
        )
        if max_ai_credits is not None and billing is not None:
            credits = credit_accounting(results, max_ai_credits, billing)
            state["credit_budget"] = credits
        write_judgment_json(state_path, state)
        if full_corpus:
            summary = summarize(pilot, results)
            write_judgment_json(output / "summary.json", summary)
            write_full_analysis(output, pilot, state, summary)
        print(f"Judge {number}/{len(pilot['requests'])}: {result['status']}", flush=True)
    if state["status"] == "running":
        state["status"] = (
            "completed" if all(result["status"] == "validated_response" for result in results)
            else "completed_with_unusable_judgments"
        )
        state["completed_at_utc"] = datetime.now(UTC).isoformat()
    else:
        state["stopped_at_utc"] = datetime.now(UTC).isoformat()
        state["progress"]["estimated_remaining_seconds"] = None
    summary = summarize(pilot, results)
    write_judgment_json(output / "summary.json", summary)
    write_judgment_json(state_path, state)
    if full_corpus:
        write_full_analysis(output, pilot, state, summary)
    return summary


def run_pilot(
    pilot: dict[str, Any], output: Path, client: CopilotGenerationClient,
) -> dict[str, Any]:
    return run_assessment(pilot, output, client)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packet", type=Path, required=True)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--execute", action="store_true")
    parser.add_argument("--max-ai-credits", type=float)
    parser.add_argument("--continue-from", type=Path)
    parser.add_argument(
        "--full-corpus", action="store_true",
        help="Select every frozen pair, rather than the 20-stratum pilot. Execution needs separate full-run approval.",
    )
    args = parser.parse_args(argv)
    try:
        pilot = load_assessment(args.packet, full_corpus=args.full_corpus)
        if (args.continue_from is not None or args.max_ai_credits is not None) and not args.full_corpus:
            raise ValueError("Credit-budgeted continuation requires --full-corpus.")
        if args.continue_from is not None and args.max_ai_credits is None:
            raise ValueError("--continue-from requires --max-ai-credits.")
        if args.max_ai_credits is not None and (
            not math.isfinite(args.max_ai_credits) or args.max_ai_credits <= 0
        ):
            raise ValueError("--max-ai-credits must be finite and positive.")
        if not args.execute:
            retained = continuation_results(pilot, args.continue_from) if args.continue_from is not None else []
            print(json.dumps({
                "judge_model": pilot["judge_model"], **pilot["budget"],
                "ai_credit_limit": args.max_ai_credits,
                "retained_requests": len(retained),
                "new_requests": len(pilot["requests"]) - len(retained),
                "interrupted_requests_not_retried": sum(result["status"] == "interrupted_unknown" for result in retained),
                "generation_requests_sent": 0,
            }, indent=2))
            return 0
        if not args.output:
            parser.error("--execute requires a new --output directory.")
        try:
            import jsonschema  # noqa: F401
        except ImportError as error:
            raise ValueError("Install judging dependencies: python -m pip install -e .[judge]") from error
        if pilot["judge_model"] not in CopilotGenerationClient.list_models():
            raise ValueError("The frozen judge model is unavailable. No substitution or generation attempted.")
        client = CopilotGenerationClient(
            model=pilot["judge_model"], max_output_tokens=pilot["budget"]["max_output_tokens_per_request"],
            max_ai_credits=REQUEST_CREDIT_RESERVE if args.max_ai_credits is not None else None,
        )
        billing = CopilotGenerationClient.model_billing(pilot["judge_model"]) if args.max_ai_credits is not None else None
        summary = run_assessment(
            pilot, args.output, client, max_ai_credits=args.max_ai_credits,
            billing=billing, continue_from=args.continue_from,
        )
        print(json.dumps(summary, indent=2))
        complete = summary["unique_requests_attempted"] == len(pilot["requests"])
        return 0 if complete and set(summary["unique_result_statuses"]) <= {"validated_response"} else 2
    except (OSError, ValueError, RuntimeError, TypeError, KeyError) as error:
        parser.exit(2, f"LLM judge assessment failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
