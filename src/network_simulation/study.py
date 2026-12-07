"""IaC Harness Orchestrator: paired generation and compiler-guided refinement."""

from __future__ import annotations

import json
import os
import random
import re
import subprocess
import time
from collections import defaultdict
from collections.abc import Callable
from dataclasses import asdict, replace
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import yaml

from network_simulation.configuration import POCConfig
from network_simulation.live_experiment import (
    LiveExperimentRunner,
    RESPONSE_EXTRACTION_POLICY,
    _extract_iac_response,
    _sha256,
    _write_json,
)
from network_simulation.scenario_context import resolve_scenario_context, render_requirements
from network_simulation.usage_accounting import call_usage, workflow_usage
from network_simulation.study_state import execution_lock, read_checkpoint, save_checkpoint
from network_simulation.scenario_targets import TARGETS, scenario_matrix
from network_simulation.robustness import PROTOCOL as ROBUSTNESS_PROTOCOL, load_variants, summarize_robustness
from network_simulation.validation.terraform_validator import TerraformValidator

ARMS = ("one_shot", "tool_feedback")
COMMON_PROMPT = """Generate a complete resource-group-scoped Azure Bicep template.
Implement the supplied high-level scenario, including its security and connectivity requirements.
Return only complete Bicep source code. Any explanation must be a valid Bicep
comment. Do not include Markdown fences, standalone prose, plans, or tool-use
announcements. Do not omit required
resources to reduce policy findings. Choose a suitable architecture, resource names,
addressing and resource relationships from the stated requirements.
No runtime probes or cloud deployment are performed by the harness.
"""


def _family(scenario_id: str) -> str:
    if scenario_id in ("NET-02", "NET-03", "NET-08", "NET-10"):
        return "three-tier"
    if scenario_id in ("NET-06", "NET-07", "NET-09"):
        return "hub-spoke"
    if scenario_id in ("NET-04", "NET-05"):
        return "egress-routing"
    return "basic"


def summarize_trials(
    trials: list[dict[str, Any]], *, seed: int, samples: int
) -> dict[str, Any]:
    """Descriptive estimates and family-clustered paired bootstrap intervals."""
    if any("target" in record for record in trials):
        return {
            "inference": "Descriptive target-stratified results; never pool clouds or IaC tools as independent repetitions.",
            "targets": {
                target: summarize_trials(
                    [{key:value for key,value in record.items() if key != "target"} for record in trials if record.get("target","azure-bicep")==target],
                    seed=seed,samples=samples,
                )
                for target in sorted({record.get("target","azure-bicep") for record in trials})
            },
        }
    if any("variant_id" in record for record in trials):
        if not all("variant_id" in record for record in trials):
            raise ValueError("Cannot pool robustness and ordinary study records.")
        return {
            "inference": "Stratified by prompt variant; perturbations are not independent scenario repetitions.",
            "variants": {
                variant: summarize_trials(
                    [{key: value for key, value in record.items() if key != "variant_id"}
                     for record in trials if record["variant_id"] == variant],
                    seed=seed, samples=samples,
                )
                for variant in sorted({record["variant_id"] for record in trials})
            },
            "robustness": summarize_robustness(trials),
        }
    by_model: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for trial in trials:
        by_model[trial["model"]].append(trial)
    result: dict[str, Any] = {
        "inference": "Exploratory estimates, not significance tests or confirmed hypotheses.",
        "models": {},
    }
    rng = random.Random(seed)
    for model, records in by_model.items():
        arms: dict[str, Any] = {}
        for arm in ARMS:
            values = [record["conditions"][arm] for record in records]
            costs = [item["cost_usd"] for item in values]
            assessed = [item for item in values if item["accepted"] is not None]
            arms[arm] = {
                "trials": len(values),
                "accepted": sum(item["accepted"] for item in assessed) if assessed else None,
                "acceptance_assessed": len(assessed),
                "acceptance_unassessed": len(values) - len(assessed),
                "acceptance_rate": sum(item["accepted"] for item in assessed) / len(assessed) if assessed else None,
                "visible_validation_pass_rate": sum(item["visible_checks_passed"] for item in values) / len(values),
                "usage": workflow_usage(values),
                "nonconverged": sum(
                    not item["visible_checks_passed"] for item in values
                ),
                "generation_failed": sum(item["generation_failed"] for item in values),
                "mean_elapsed_seconds_all_trials": sum(
                    item["elapsed_seconds"] for item in values
                )
                / len(values),
                "mean_cost_usd_all_trials": sum(costs) / len(costs)
                if all(cost is not None for cost in costs)
                else None,
                "unknown_cost_trials": sum(cost is None for cost in costs),
                "mean_elapsed_seconds_accepted_only": (
                    sum(item["elapsed_seconds"] for item in values if item["accepted"])
                    / sum(item["accepted"] is True for item in values)
                    if any(item["accepted"] for item in values)
                    else None
                ),
            }
        comparisons = {}
        for control in ("one_shot",):
            differences: dict[str, list[int]] = defaultdict(list)
            for record in records:
                differences[record["family"]].append(
                    int(record["conditions"]["tool_feedback"]["visible_checks_passed"])
                    - int(record["conditions"][control]["visible_checks_passed"])
                )
            flattened = [value for group in differences.values() for value in group]
            interval = None
            if len(differences) >= 2:
                groups = list(differences.values())
                estimates = []
                for _ in range(samples):
                    selected = [
                        value
                        for group in rng.choices(groups, k=len(groups))
                        for value in group
                    ]
                    estimates.append(sum(selected) / len(selected))
                estimates.sort()
                interval = [
                    estimates[int(0.025 * (samples - 1))],
                    estimates[int(0.975 * (samples - 1))],
                ]
            comparisons[f"tool_feedback_minus_{control}"] = {
                "outcome": "compilation_provider_validation",
                "paired_risk_difference": sum(flattened) / len(flattened),
                "family_cluster_bootstrap_95_interval": interval,
                "independent_families": len(differences),
                "interval_limitation": "Few families yield unstable intervals; absent with fewer than two.",
            }
        result["models"][model] = {
            "conditions": arms,
            "paired_comparisons": comparisons,
        }
    return result


class ControlledStudyRunner:
    def __init__(
        self,
        *,
        workspace_dir: str | Path,
        config: POCConfig,
        llm_clients: dict[str, Callable[[str], str]] | None = None,
        bicep_compiler: Any = None,
        checkov_validator: Any = None,
        conftest_validator: Any = None,
        terraform_validator: Any = None,
    ) -> None:
        self.workspace = Path(workspace_dir).resolve()
        self.config = config
        self.clients = dict(llm_clients or {})
        self.validator = LiveExperimentRunner(
            workspace_dir=self.workspace,
            config=config,
            bicep_compiler=bicep_compiler,
            checkov_validator=checkov_validator,
            conftest_validator=conftest_validator,
        )
        self.call_ledger: list[dict[str, Any]] = []
        self.terraform = terraform_validator or TerraformValidator(self.workspace)

    def plan(self, scenario_ids: list[str]) -> dict[str, Any]:
        self.config.study.validate()
        if self.config.cloud.enabled:
            raise ValueError("IaC harness studies are static-only; cloud deployment evaluation has been removed.")
        if self.config.validation.run_checkov or self.config.validation.run_opa_policies:
            raise ValueError("IaC harness studies use compilation/provider validation only; set checkov and opa to false.")
        if not scenario_ids or any(not isinstance(key, str) for key in scenario_ids):
            raise ValueError("Select at least one scenario ID.")
        keys = [key.upper() for key in scenario_ids]
        if len(set(keys)) != len(keys):
            raise ValueError("Scenario IDs must not be duplicated.")
        if any(re.fullmatch(r"NET-\d{2}", key) is None for key in keys):
            raise ValueError("Scenario IDs must identify NET-XX YAML specifications.")
        models = self.config.study.models or [self.config.llm.model_name]
        if self.config.llm.provider not in ("azure_responses", "copilot"):
            raise ValueError(f"Unsupported LLM provider: {self.config.llm.provider}")
        if self.config.llm.provider == "azure_responses" and any(
            model not in self.config.llm.available_models for model in models
        ):
            raise ValueError(
                "All study models must be supported by the configured provider."
            )
        scenarios = {}
        implementations = []
        skipped_variants = []
        for key in keys:
            sources: dict[str, str] = {}

            def load(parent: str, sources: dict[str, str] = sources) -> dict[str, Any]:
                path = self.workspace / "scenarios" / "specs" / f"{parent}.yml"
                sources[parent] = path.read_text(encoding="utf-8")
                return yaml.safe_load(sources[parent])

            resolved = resolve_scenario_context(key, load)
            if "family" in resolved or "supported_targets" in resolved:
                if self.config.cloud.enabled:
                    raise ValueError("High-level target scenarios support static-only validation.")
                scenario, bindings, skipped = scenario_matrix(key, resolved, sources, self.config.study.targets)
                if bindings:
                    scenarios[key] = scenario
                implementations.extend(bindings)
                skipped_variants.extend(skipped)
                continue
            skipped_variants.extend(
                {"intent": key, "target": target, "reason": "Legacy NET-01 through NET-10 require Azure/Bicep; their original provider-specific requirements are not rewritten."}
                for target in self.config.study.targets if target != "azure-bicep"
            )
            if "azure-bicep" not in self.config.study.targets:
                continue
            scenarios[key] = {
                "specification": resolved,
                "sources": sources,
                "scope": "provider_specific",
                "family": _family(key),
                "specification_sha256": _sha256(
                    yaml.safe_dump(resolved, sort_keys=True)
                ),
            }
            implementations.append({"scenario_id": key, "target": "azure-bicep"})
        if not implementations:
            raise ValueError("No supported scenario/target variants were selected.")
        active_targets = {binding["target"] for binding in implementations}
        terraform_targets = {target for target in active_targets if TARGETS[target]["language"] == "terraform"}
        if terraform_targets and (not self.config.validation.validate_terraform_syntax or self.config.validation.run_opa_policies):
            raise ValueError("Terraform requires validate_terraform_syntax: true and opa: false. Existing ARM Rego policies cannot validate Terraform.")
        for scenario in scenarios.values():
            scenario["specification_sha256"] = _sha256(yaml.safe_dump(scenario["specification"],sort_keys=True))
            scenario["requirements_sha256"] = _sha256(render_requirements(scenario["specification"]))
            if self.config.study.robustness_variants:
                scenario["prompt_variants"] = load_variants(
                    self.workspace, scenario["specification"],
                    seed=self.config.study.random_seed, count=self.config.study.robustness_variants,
                )
        rng = random.Random(self.config.study.random_seed)
        endpoint = urlsplit(self.config.llm.azure_endpoint or "")
        jobs = [
            {"scenario_id": binding["scenario_id"], "model": model, "repetition": repetition,
             **({"target": binding["target"], "intent": binding["scenario_id"]}
                if "intent" in scenarios[binding["scenario_id"]] else {})}
            for model in models
            for binding in implementations
            for repetition in range(1, self.config.study.repetitions + 1)
        ]
        rng.shuffle(jobs)
        if self.config.study.robustness_variants:
            jobs = [
                {**job, "variant_id": variant}
                for job in jobs
                for variant in scenarios[job["scenario_id"]]["prompt_variants"]
            ]
            rng.shuffle(jobs)
        for job in jobs:
            job["arm_order"] = rng.sample(list(ARMS), k=len(ARMS))
        return {
            "schema_version": 1,
            "mode": "controlled_study",
            "scenario_layout": "independent-intent-target-matrix-v1",
            "prompt_protocol": "human-readable-requirements-code-only-v3",
            "response_extraction_policy": RESPONSE_EXTRACTION_POLICY,
            "workflow_protocol": "compilation-paired-two-arm-v1",
            **({"robustness_protocol": ROBUSTNESS_PROTOCOL} if self.config.study.robustness_variants else {}),
            "conditions": list(ARMS),
            "execution_blockers": [],
            "models": models,
            "requested_scenarios":keys,
            "skipped_variants":skipped_variants,
            "scenario_target_matrix": [
                {**binding, "cloud": TARGETS[binding["target"]]["cloud"], "method": TARGETS[binding["target"]]["language"]}
                for binding in implementations
            ],
            "target_definitions": {target: dict(TARGETS[target]) for target in sorted(active_targets)},
            "target_prompts": {target:self._target_prompt(target) for target in sorted(active_targets)},
            "target_implementation_sha256": {
                filename.name:_sha256((Path(__file__).parent / filename).read_text(encoding="utf-8"))
                for filename in (Path("scenario_targets.py"),Path("scenario_context.py"),Path("robustness.py"),Path("usage_accounting.py"),Path("live_experiment.py"),Path("validation") / "terraform_validator.py",Path("validation") / "checkov_validator.py",Path("validation") / "environment.py")
            },
            "provider": self.config.llm.provider,
            "authentication_mode": self.config.llm.authentication_mode,
            "endpoint_host": endpoint.hostname,
            "endpoint_path": endpoint.path,
            "endpoint_api_version": parse_qs(endpoint.query).get("api-version", [None])[
                0
            ],
            "study": asdict(self.config.study),
            "cloud": asdict(self.config.cloud),
            "validation": asdict(self.config.validation),
            "generation_settings": self.config.llm.generation_settings,
            "common_prompt": COMMON_PROMPT,
            "common_prompt_sha256": _sha256(COMMON_PROMPT),
            "runner_implementation_sha256": _sha256(Path(__file__).read_text(encoding="utf-8")),
            "scenarios": scenarios,
            "schedule": jobs,
            "maximum_physical_model_calls": len(jobs)
            * self.config.study.max_iterations
            if self.config.llm.provider != "copilot" else None,
            "maximum_generation_requests": len(jobs)
            * self.config.study.max_iterations,
            "model_call_accounting": "Copilot SDK invocations; backend retries may add inference calls."
            if self.config.llm.provider == "copilot" else "Direct Responses API requests.",
            "maximum_cloud_deployments": 0,
            "primary_outcome": "Final compilation/provider-validation pass; requirement satisfaction is unassessed.",
            "stopping_rule": "Stop on compilation/provider-validation pass, generation failure, or K attempts.",
            "exclusions": "No post-generation trial exclusions. Operational failures remain in the denominator.",
            "shared_initial_cost": "Each workflow includes the common candidate cost; physical ledger counts it once.",
            "cost_basis": "Copilot allowance/credits; token prices are not Copilot invoices."
            if self.config.llm.provider == "copilot" else "Nominal model-token cost estimates from user rates, not invoices. Azure resource costs and caching discounts are not inferred.",
            "paid_execution": False,
        }

    def run(
        self, scenario_ids: list[str], *, allow_browser_auth: bool = False,
        resume_from: Path | None = None,
        on_started: Callable[[Path], None] | None = None,
        rerun_of: str | None = None,
    ) -> dict[str, Any]:
        plan = self.plan(scenario_ids)
        if plan["execution_blockers"]:
            raise ValueError(" ".join(plan["execution_blockers"]))
        root = Path(self.config.experiment.output_directory)
        if not root.is_absolute():
            root = self.workspace / root
        directory = resume_from.resolve() if resume_from else (
            root / f"study-{datetime.now(UTC):%Y%m%dT%H%M%SZ}-{uuid4().hex[:8]}"
        ).resolve()
        if resume_from:
            if self.config.cloud.enabled:
                raise ValueError("Resume is supported only for static studies.")
            read_checkpoint(directory)
        else:
            directory.mkdir(parents=True, exist_ok=False)
        with execution_lock(directory):
            try:
                return self._run_locked(
                    scenario_ids, plan, directory, allow_browser_auth=allow_browser_auth,
                    resume=resume_from is not None, on_started=on_started, rerun_of=rerun_of,
                )
            finally:
                self.terraform.close()

    def _run_locked(
        self, scenario_ids: list[str], plan: dict[str, Any], directory: Path, *,
        allow_browser_auth: bool, resume: bool,
        on_started: Callable[[Path], None] | None, rerun_of: str | None,
    ) -> dict[str, Any]:
        started = time.perf_counter()
        if resume:
            checkpoint = read_checkpoint(directory)
            manifest = checkpoint["manifest"]
            if Path(manifest["output_directory"]).resolve() != directory:
                raise ValueError("Resume requires the original execution location; use a full rerun for moved results.")
            for field, value in plan.items():
                if field not in {"paid_execution", "maximum_generation_requests", "maximum_physical_model_calls"} and manifest.get(field) != value:
                    raise ValueError(f"Resume rejected: frozen study field changed: {field}. Use a full rerun.")
            if manifest["status"] in ("completed", "completed_with_operational_failures"):
                return manifest
            self.call_ledger = checkpoint["calls"]
            history = manifest.setdefault("resume_history", [])
            abandoned = []
            unknown = 0
            recorded_archives = {
                archive for item in history for archive in item["archived_partial_trials"]
            }
            for index, job in enumerate(plan["schedule"], 1):
                if index <= len(manifest["trials"]):
                    continue
                partial = directory / f"trial-{index:05d}"
                archives_root = directory / "interrupted-attempts"
                if partial.exists():
                    if not partial.resolve().is_relative_to(directory):
                        raise ValueError("Partial trial resolves outside its execution directory.")
                    archive = archives_root / f"{partial.name}-{uuid4().hex[:8]}"
                    archive.parent.mkdir(exist_ok=True)
                    # Archive before retrying; never edit or reuse an unfinished trajectory.
                    partial.rename(archive)
                # Also recover a rename interrupted before its checkpoint was committed.
                for archive in sorted(archives_root.glob(f"{partial.name}-*")):
                    if str(archive) in recorded_archives:
                        continue
                    abandoned.append(str(archive))
                    for prompt in sorted(archive.rglob("prompt.txt")):
                        generation = prompt.with_name("generation.json")
                        if generation.is_file():
                            record = json.loads(generation.read_text(encoding="utf-8"))
                            if not isinstance(record, dict) or record.get("model") != job["model"] or record.get("status") not in ("generated", "generation_failed"):
                                raise ValueError("Invalid archived generation evidence.")
                            record["directory"] = str(prompt.parent)
                            record["excluded_from_completed_trials"] = True
                            self.call_ledger.append(record)
                        else:
                            unknown += 1
            history.append({
                "resumed_at_utc": datetime.now(UTC).isoformat(),
                "completed_trials_preserved": len(manifest["trials"]),
                "archived_partial_trials": abandoned,
                "unknown_interrupted_requests": unknown,
            })
            manifest["unknown_interrupted_requests"] = sum(
                item["unknown_interrupted_requests"] for item in history
            )
            manifest["maximum_generation_requests"] = plan["maximum_generation_requests"] + sum(
                call.get("excluded_from_completed_trials", False) for call in self.call_ledger
            ) + manifest["unknown_interrupted_requests"]
            manifest.pop("preflight_errors", None)
            manifest.pop("error", None)
        else:
            self.call_ledger = []
            manifest = {
                **plan, "output_directory": str(directory), "status": "started",
                "created_at_utc": datetime.now(UTC).isoformat(), "trials": [],
                "tool_versions": self.validator._tool_versions(),
            }
            if rerun_of:
                manifest["rerun_of"] = rerun_of
            self.config.save_yaml(str(directory / "config.yaml"))
        manifest.update(status="started", runner_pid=os.getpid())
        manifest["elapsed_seconds_excludes_uncheckpointed_interruptions"] = resume
        manifest["generation_requests"] = len(self.call_ledger)
        save_checkpoint(directory, manifest, self.call_ledger)
        if on_started:
            on_started(directory)
        targets = {binding["target"] for binding in plan["scenario_target_matrix"]}
        errors = self.validator._preflight_errors() if "azure-bicep" in targets else []
        tf_targets = sorted(target for target in targets if TARGETS[target]["language"] == "terraform")
        if tf_targets:
            errors.extend(self.terraform.preflight(tf_targets,initialize=True))
            manifest["tool_versions"]["terraform"] = getattr(self.terraform,"tool_version",None)
        if not errors and self.config.llm.provider == "copilot" and any(
            model not in self.clients for model in plan["models"]
        ):
            try:
                manifest["provider_models"] = self.config.llm.discover_models(
                    allow_login=allow_browser_auth
                )
                unavailable = set(plan["models"]) - set(manifest["provider_models"])
                if unavailable:
                    errors.append(
                        f"Copilot models unavailable or disabled: {', '.join(sorted(unavailable))}. "
                        "Discover available models and explicitly update study.models."
                    )
            except (ValueError, RuntimeError) as error:
                errors.append(str(error))
        if "azure-bicep" in targets and not self.config.validation.validate_bicep_syntax:
            errors.append(
                "Controlled studies require Bicep compilation."
            )
        if errors:
            manifest.update(status="blocked_preflight", preflight_errors=errors)
            save_checkpoint(directory, manifest, self.call_ledger)
            return manifest
        for scenario_id, scenario in plan["scenarios"].items():
            destination = directory / "specifications" / scenario_id
            if resume and destination.exists():
                continue
            for source_id, text in scenario["sources"].items():
                path = destination / "sources" / f"{source_id}.yml"
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8")
            _write_json(destination / "resolved.json", scenario["specification"])
        for index, job in enumerate(plan["schedule"], 1):
            if index <= len(manifest["trials"]):
                continue
            trial_directory = directory / f"trial-{index:05d}"
            try:
                if job["model"] not in self.clients:
                    self.clients[job["model"]] = replace(
                        self.config.llm, model_name=job["model"]
                    ).create_client()
            except ValueError as error:
                manifest.update(
                    status="blocked_model_configuration", error=self._redact(str(error))
                )
                save_checkpoint(directory, manifest, self.call_ledger)
                return manifest
            record = self._trial(
                job, plan["scenarios"][job["scenario_id"]], trial_directory
            )
            manifest["trials"].append(record)
            manifest["generation_requests"] = len(self.call_ledger)
            manifest["physical_model_calls"] = (
                None if self.config.llm.provider == "copilot" or resume else len(self.call_ledger)
            )
            manifest["paid_execution"] = True
            save_checkpoint(directory, manifest, self.call_ledger)
        manifest["summary"] = summarize_trials(
            manifest["trials"],
            seed=self.config.study.random_seed,
            samples=self.config.study.bootstrap_samples,
        )
        manifest["summary"]["usage"] = {
            "accounting": "Unique execution/model totals count each saved request once. Condition attribution includes the shared initial candidate in each workflow; never sum condition rows as billing totals.",
            "unique_execution": call_usage(self.call_ledger),
            "unique_by_model": {
                model: call_usage([call for call in self.call_ledger if call["model"] == model])
                for model in plan["models"]
            },
            "workflow_by_model_condition": {
                model: {
                    arm: workflow_usage([trial["conditions"][arm] for trial in manifest["trials"] if trial["model"] == model])
                    for arm in ARMS
                } for model in plan["models"]
            },
        }
        manifest["status"] = (
            "completed"
            if all(
                not condition.get("operational_error")
                for trial in manifest["trials"]
                for condition in trial["conditions"].values()
            )
            else "completed_with_operational_failures"
        )
        manifest["elapsed_seconds"] = manifest.get("elapsed_seconds", 0) + time.perf_counter() - started
        manifest["completed_at_utc"] = datetime.now(UTC).isoformat()
        _write_json(directory / "summary.json", manifest["summary"])
        save_checkpoint(directory, manifest, self.call_ledger)
        return manifest

    @staticmethod
    def _target_prompt(target: str) -> str:
        gcp_context = (
            f" Use hashicorp/{TARGETS[target]['provider']} {TARGETS[target]['version']} for Google Cloud (GCP). The harness supplies the placeholder project iac-static-validation and default region us-central1; choose any required zones or resource-specific regions explicitly."
            if target == "gcp-terraform" else ""
        )
        dialect = (
            "Generate a complete resource-group-scoped Azure Bicep template for the supplied requirements."
            if target=="azure-bicep" else
            f"Generate complete Terraform HCL for {TARGETS[target]['cloud']}. The harness supplies the pinned official provider configuration and region; do not duplicate that configuration or include a backend. Use Terraform language constructs as needed for the requirements. Candidates are checked directly with terraform validate, without a custom HCL parser or structural restrictions. Modules or additional providers requiring initialization must already be available; the harness initializes only its pinned provider before loading candidate code."
        )
        language = "Bicep" if target == "azure-bicep" else "Terraform HCL"
        return dialect + gcp_context + f"\nChoose the architecture, names, addressing and relationships needed to satisfy the high-level scenario. Do not deploy application workloads or runtime probe VMs. Return only complete {language} source code. Any explanation must be a valid {language} comment. Do not include Markdown fences, standalone prose, plans, or tool-use announcements. Static validation does not prove network behavior.\n"

    def _redact(self, text: str) -> str:
        for value in (
            self.config.llm.azure_api_key,
            self.config.llm.openai_api_key,
            self.config.llm.anthropic_api_key,
        ):
            if value:
                text = text.replace(value, "[REDACTED]")
        return text

    def _generate(self, model: str, prompt: str, directory: Path, target: str = "azure-bicep") -> dict[str, Any]:
        directory.mkdir(parents=True, exist_ok=False)
        (directory / "prompt.txt").write_text(prompt, encoding="utf-8")
        started = time.perf_counter()
        record: dict[str, Any] = {
            "model": model,
            "target":target,
            "prompt_sha256": _sha256(prompt),
            "directory": str(directory),
            "usage": None,
            "cost_usd": None,
            "status": "generation_failed",
            "response_extraction": {"policy": RESPONSE_EXTRACTION_POLICY, "status": "rejected"},
        }
        client = self.clients[model]
        try:
            response = client(prompt)
            if not isinstance(response, str) or not response.strip():
                raise ValueError("Model returned empty/non-text output.")
            (directory / "response.txt").write_text(response, encoding="utf-8")
            record["response_sha256"] = _sha256(response)
            template, mode = _extract_iac_response(response, TARGETS[target]["language"])
            record["response_extraction"].update(status="extracted", mode=mode)
            (directory / TARGETS[target]["file"]).write_text(template, encoding="utf-8")
            record.update(
                status="generated",
                template_sha256=_sha256(template),
                response_sha256=_sha256(response),
            )
        except (OSError, ValueError, RuntimeError, TypeError, KeyError) as error:
            record["error"] = self._redact(str(error))
        usage = getattr(client, "last_usage", None)
        record["response_metadata"] = getattr(client, "last_response_metadata", {})
        if isinstance(usage, dict) and all(
            type(usage.get(key)) is int and usage[key] >= 0
            for key in ("input_tokens", "output_tokens")
        ):
            record["usage"] = {
                key: usage[key] for key in ("input_tokens", "output_tokens")
            }
            study = self.config.study
            input_price, output_price = study.model_prices.get(
                model,
                [study.input_usd_per_million, study.output_usd_per_million],
            )
            if (
                self.config.llm.provider != "copilot"
                and input_price is not None
                and output_price is not None
            ):
                record["cost_usd"] = (
                    usage["input_tokens"] * input_price
                    + usage["output_tokens"] * output_price
                ) / 1_000_000
        record["generation_seconds"] = time.perf_counter() - started
        self.call_ledger.append(record)
        _write_json(directory / "generation.json", record)
        return record

    def _visible(self, candidate: dict[str, Any], scenario_id: str) -> dict[str, Any]:
        if candidate["status"] != "generated":
            return {"generation": {"status": "failed", "error": candidate["error"]}}
        path = Path(candidate["directory"])
        started = time.perf_counter()
        target = candidate.get("target", "azure-bicep")
        try:
            if target == "azure-bicep":
                report = self.validator.validate_candidate(path / "template.bicep",scenario_id)
                validation = {"bicep": report["bicep"]}
            else:
                compiled = self.terraform.validate(path / "main.tf",target)
                validation = {"terraform": compiled}
        except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
            validation = {
                "bicep" if target == "azure-bicep" else "terraform": {
                    "status": "error", "error": self._redact(str(error)),
                }
            }
        candidate["validation_seconds"] = time.perf_counter() - started
        _write_json(path / "validation.json", validation)
        return validation

    @staticmethod
    def _passed(validation: dict[str, Any]) -> bool:
        return bool(validation) and all(
            value.get("status") == "passed"
            for value in validation.values()
        )

    def _trial(
        self, job: dict[str, Any], scenario: dict[str, Any], directory: Path
    ) -> dict[str, Any]:
        spec = (
            scenario["prompt_variants"][job["variant_id"]]
            if "variant_id" in job else render_requirements(scenario["specification"])
        )
        target = job.get("target", scenario.get("target", "azure-bicep"))
        source_file = TARGETS[target]["file"]
        generation_options = {"target":target} if target != "azure-bicep" else {}
        prompt = (
            (self._target_prompt(target) if "intent" in scenario or "target" in scenario else COMMON_PROMPT)
            + "\nScenario:\n"
            + spec
        )
        initial = self._generate(job["model"], prompt, directory / "shared-initial",**generation_options)
        initial_validation = self._visible(initial, job["scenario_id"])
        trajectories = {}
        for arm in job["arm_order"]:
            candidates = [initial]
            validations = [initial_validation]
            limit = 1 if arm == "one_shot" else self.config.study.max_iterations
            for iteration in range(2, limit + 1):
                if candidates[-1]["status"] != "generated" or self._passed(
                    validations[-1]
                ):
                    break
                previous = (
                    Path(candidates[-1]["directory"]) / source_file
                ).read_text(encoding="utf-8")
                instruction = (
                    "Repair the template using these compiler/provider diagnostics:\n"
                    + json.dumps(validations[-1], indent=2)
                )
                revised = self._generate(
                    job["model"],
                    prompt + "\n" + instruction + "\nCurrent template:\n" + previous
                    + "\nReturn only the complete corrected source code. Any explanation must be a valid comment in the target language. Do not include Markdown fences, standalone prose, plans, or tool-use announcements.",
                    directory / arm / f"iteration-{iteration:02d}",
                    **generation_options,
                )
                candidates.append(revised)
                validations.append(self._visible(revised, job["scenario_id"]))
            trajectories[arm] = (candidates, validations)
        conditions = {}
        for arm in ARMS:
            candidates, validations = trajectories[arm]
            final = candidates[-1]
            visible_passed = self._passed(validations[-1])
            operational_error = final["status"] != "generated" or any(
                value.get("status")
                in (
                    "error",
                    "unavailable_or_failed",
                    "unavailable",
                    "no_checks_executed",
                )
                for value in validations[-1].values()
            )
            costs = [item["cost_usd"] for item in candidates]
            conditions[arm] = {
                "accepted": None,
                "requirement_assessment": {"status": "awaiting_human_review", "decision": None},
                "acceptance_scope": "human_review_pending",
                "visible_checks_passed": visible_passed,
                "generation_failed": any(
                    item["status"] != "generated" for item in candidates
                ),
                "operational_error": operational_error,
                "attempts": len(candidates),
                "elapsed_seconds": sum(
                    item["generation_seconds"] + item.get("validation_seconds", 0)
                    for item in candidates
                ),
                "cost_usd": sum(costs)
                if all(cost is not None for cost in costs)
                else None,
                "usage": {
                    key: sum(item["usage"][key] for item in candidates)
                    for key in ("input_tokens", "output_tokens")
                }
                if all(item["usage"] is not None for item in candidates)
                else None,
                "usage_accounting": call_usage(candidates),
                "candidates": [item["directory"] for item in candidates],
            }
        record = {
            **job,
            "family": scenario["family"],
            "specification_sha256": scenario["specification_sha256"],
            "requirements_sha256": _sha256(spec),
            "conditions": conditions,
        }
        if self.config.study.assessment_mode == "human_review":
            _write_json(directory / "requirements-review.json", {
                "status": "awaiting_human_review",
                "requirements": spec,
                "scope": "Review preparation only. Model and condition are not blinded. No human evaluation or quality score has been recorded.",
                "candidates": {
                    arm: {"artifact_directory": value["candidates"][-1], "decision": None, "rationale": None}
                    for arm, value in conditions.items()
                },
            })
        _write_json(directory / "result.json", record)
        return record
