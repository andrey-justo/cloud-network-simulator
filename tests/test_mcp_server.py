import asyncio
import importlib
import json
import sys
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import pytest
import yaml

pytest.importorskip("mcp", reason="Install the mcp extra for MCP interface tests.")
mcp_server = importlib.import_module("network_simulation.mcp_server")

REQUEST = {
    "scenario": {
        "name": "Private application network",
        "objective": "Connect application and database subnets without public database access.",
        "family": "segmentation",
        "acceptance_criteria": ["Application can reach the database on TCP 5432."],
        "security_requirements": ["The database must not accept public ingress."],
    },
    "targets": ["azure-bicep"],
    "model": "gpt-5.3-codex",
    "max_iterations": 2,
}


def test_prepare_uses_harness_plan_without_generation_or_changing_catalog(tmp_path, monkeypatch):
    from network_simulation.configuration import LLMConfig

    def forbidden(*args, **kwargs):
        pytest.fail("Preparation must not authenticate, generate, or initialize providers.")

    monkeypatch.setattr(LLMConfig, "create_client", forbidden)
    monkeypatch.setattr(LLMConfig, "discover_models", forbidden)
    monkeypatch.setattr(mcp_server.TerraformValidator, "preflight", forbidden)
    catalog = tmp_path / "scenarios" / "specs"
    catalog.mkdir(parents=True)
    existing = catalog / "NET-01.yml"
    existing.write_text("original catalog entry", encoding="utf-8")
    request = deepcopy(REQUEST)
    request["targets"].append("aws-terraform")
    prepared = mcp_server.HarnessService(tmp_path).prepare(
        mcp_server.StudyRequest.model_validate(request),
    )
    plan = prepared["plan"]
    assert prepared["execution_enabled"] is False
    assert plan["paid_execution"] is False
    assert plan["maximum_generation_requests"] == 4
    assert plan["maximum_cloud_deployments"] == 0
    assert plan["conditions"] == ["one_shot", "tool_feedback"]
    assert {item["target"] for item in plan["scenario_target_matrix"]} == set(request["targets"])
    specification = plan["scenarios"]["NET-01"]["specification"]
    assert specification["security_requirements"] == request["scenario"]["security_requirements"]
    directory = Path(prepared["workspace"])
    assert directory.parent == tmp_path / "results" / "mcp-requests"
    assert json.loads((directory / "preview.json").read_text()) == plan
    assert json.loads((directory / "request.json").read_text())["scenario"]["name"] == request["scenario"]["name"]
    assert existing.read_text(encoding="utf-8") == "original catalog entry"
    assert not (directory / "runs").exists()


@pytest.mark.parametrize("changes", [
    {"scenario": {**REQUEST["scenario"], "acceptance_criteria": []}},
    {"scenario": {**REQUEST["scenario"], "objective": " "}},
    {"scenario": {**REQUEST["scenario"], "extends": ["..\\..\\outside"]}},
    {"scenario": {**REQUEST["scenario"], "resources": {"prescribed": "graph"}}},
    {"max_iterations": True},
    {"max_iterations": 0},
    {"targets": ["unknown-target"]},
    {"output_directory": "..\\outside"},
])
def test_structured_input_rejects_missing_requirements_and_execution_overrides(changes):
    with pytest.raises(ValueError):
        mcp_server.StudyRequest.model_validate({**REQUEST, **changes})


@pytest.mark.parametrize("scope,supported,targets", [
    ("portable", ["azure-bicep"], ["azure-bicep"]),
    ("provider_specific", None, ["azure-bicep"]),
    ("provider_specific", ["aws-terraform"], ["azure-bicep"]),
])
def test_prepare_preserves_existing_target_eligibility_rules(tmp_path, scope, supported, targets):
    request = deepcopy(REQUEST)
    request["scenario"].update(scope=scope, supported_targets=supported)
    request["targets"] = targets
    service = mcp_server.HarnessService(tmp_path)
    with pytest.raises(ValueError):
        service.prepare(mcp_server.StudyRequest.model_validate(request))
    assert not (tmp_path / "results").exists()


def test_execution_requires_both_startup_permission_and_request_approval(tmp_path):
    for enabled, approved, message in (
        (False, True, "Execution is disabled"),
        (True, False, "Explicit user approval"),
        (True, True, "Unknown prepared_id"),
    ):
        service = mcp_server.HarnessService(tmp_path, allow_execute=enabled)
        with pytest.raises(ValueError, match=message):
            service.execute("not-a-path", authorize_paid_calls=approved)
    assert not (tmp_path / "results").exists()


def install_fake_runner(monkeypatch, *, blocked=False):
    original = mcp_server.ControlledStudyRunner
    prompts = []
    auth_flags = []

    class Runner(original):
        def __init__(self, **kwargs):
            def generate(prompt):
                prompts.append(prompt)
                return "param fixture string = 'MCP test'\n"

            def compile_template(source, output):
                output.write_text('{"resources": []}', encoding="utf-8")
                return {
                    "status": "failed" if len(prompts) == 1 else "passed",
                    "diagnostic": "MCP_TEST_DIAGNOSTIC",
                }

            config = kwargs["config"]
            super().__init__(
                **kwargs,
                llm_clients={config.llm.model_name: generate},
                bicep_compiler=SimpleNamespace(
                    executable=None if blocked else "fake-bicep",
                    validate=compile_template,
                ),
            )

        def run(self, *args, **kwargs):
            auth_flags.append(kwargs["allow_browser_auth"])
            return super().run(*args, **kwargs)

    monkeypatch.setattr(mcp_server, "ControlledStudyRunner", Runner)
    return prompts, auth_flags


def test_execute_runs_existing_paired_protocol_once_and_persists_evidence(tmp_path, monkeypatch):
    prompts, auth_flags = install_fake_runner(monkeypatch)
    service = mcp_server.HarnessService(tmp_path, allow_execute=True)
    prepared = service.prepare(mcp_server.StudyRequest.model_validate(REQUEST))
    result = service.execute(prepared["prepared_id"], authorize_paid_calls=True)
    assert result["status"] == "completed"
    assert result["generation_requests"] == 2
    assert len(prompts) == 2
    assert "MCP_TEST_DIAGNOSTIC" in prompts[1]
    assert "Application can reach the database on TCP 5432." in prompts[0]
    assert auth_flags == [False]
    trial = result["trials"][0]
    initial = {arm["candidates"][0] for arm in trial["conditions"].values()}
    assert len(initial) == 1
    assert trial["conditions"]["one_shot"]["visible_checks_passed"] is False
    assert trial["conditions"]["tool_feedback"]["visible_checks_passed"] is True
    assert all(arm["accepted"] is None for arm in trial["conditions"].values())
    directory = Path(result["output_directory"])
    assert json.loads((directory / "manifest.json").read_text())["status"] == "completed"
    assert (directory / "specifications" / "NET-01" / "sources" / "NET-01.yml").is_file()
    with pytest.raises(ValueError, match="already been submitted"):
        service.execute(prepared["prepared_id"], authorize_paid_calls=True)
    assert len(prompts) == 2


def test_execute_rejects_changed_prepared_requirements_before_model_calls(tmp_path, monkeypatch):
    prompts, _ = install_fake_runner(monkeypatch)
    service = mcp_server.HarnessService(tmp_path, allow_execute=True)
    prepared = service.prepare(mcp_server.StudyRequest.model_validate(REQUEST))
    path = Path(prepared["workspace"]) / "scenarios" / "specs" / "NET-01.yml"
    specification = yaml.safe_load(path.read_text(encoding="utf-8"))
    specification["objective"] = "Changed after approval"
    path.write_text(yaml.safe_dump(specification), encoding="utf-8")
    with pytest.raises(ValueError, match="inputs changed"):
        service.execute(prepared["prepared_id"], authorize_paid_calls=True)
    assert prompts == []


def test_blocked_execution_is_an_error_with_saved_evidence(tmp_path, monkeypatch):
    prompts, _ = install_fake_runner(monkeypatch, blocked=True)
    service = mcp_server.HarnessService(tmp_path, allow_execute=True)
    prepared = service.prepare(mcp_server.StudyRequest.model_validate(REQUEST))
    with pytest.raises(RuntimeError, match="blocked_preflight.*Evidence:"):
        service.execute(prepared["prepared_id"], authorize_paid_calls=True)
    assert prompts == []
    directory = next((Path(prepared["workspace"]) / "runs").glob("study-*"))
    manifest = directory / "manifest.json"
    assert json.loads(manifest.read_text())["status"] == "blocked_preflight"


def test_stdio_mcp_discovers_schema_prepares_scenario_and_reports_tool_errors(tmp_path):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    async def exercise():
        async with (
            asyncio.timeout(30),
            stdio_client(StdioServerParameters(
                command=sys.executable,
                args=["-m", "network_simulation.mcp_server", "--workspace", str(tmp_path)],
            )) as (read, write),
            ClientSession(read, write) as session,
        ):
            await session.initialize()
            tools = {tool.name: tool for tool in (await session.list_tools()).tools}
            assert set(tools) == {"prepare_study", "execute_study"}
            definitions = tools["prepare_study"].inputSchema["$defs"]
            assert set(definitions["ScenarioInput"]["required"]) == {
                "name", "objective", "family", "acceptance_criteria",
            }
            invalid = await session.call_tool("prepare_study", {"request": {
                **REQUEST, "scenario": {"name": "Incomplete"},
            }})
            assert invalid.isError
            assert not (tmp_path / "results").exists()
            prepared = await session.call_tool("prepare_study", {"request": REQUEST})
            assert not prepared.isError
            result = prepared.structuredContent
            assert result["plan"]["maximum_generation_requests"] == 2
            assert (Path(result["workspace"]) / "preview.json").is_file()
            disabled = await session.call_tool("execute_study", {
                "prepared_id": result["prepared_id"],
                "authorize_paid_calls": True,
            })
            assert disabled.isError
            assert "Execution is disabled" in disabled.content[0].text

    asyncio.run(exercise())
