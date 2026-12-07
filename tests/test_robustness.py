import json
import shutil
from copy import deepcopy
from dataclasses import asdict, replace
from pathlib import Path

import pytest
import yaml
from test_study import ROOT, make_runner

from network_simulation.dto import RobustnessBundleDTO
from network_simulation.robustness import (
    bundle_path,
    load_variants,
    main,
    make_bundle,
    write_bundle,
)
from network_simulation.scenario_context import render_requirements
from network_simulation.study import summarize_trials
from network_simulation.study_retry import retry_trial
from network_simulation.study_state import read_checkpoint, save_checkpoint


def prepared_runner(tmp_path, *, count=2, client=None):
    runner, prompts = make_runner(tmp_path, pass_visible=True, client=client)
    runner.workspace = tmp_path
    specs = tmp_path / "scenarios" / "specs"
    specs.mkdir(parents=True)
    shutil.copyfile(ROOT / "scenarios" / "specs" / "NET-11.yml", specs / "NET-11.yml")
    original = runner.plan(["NET-11"])["scenarios"]["NET-11"]["specification"]
    path = bundle_path(tmp_path, "NET-11", runner.config.study.random_seed, count)
    path.parent.mkdir(parents=True)
    write_bundle(path, make_bundle(original, seed=runner.config.study.random_seed, count=count))
    runner.config.study.robustness_variants = count
    return runner, prompts, original, path


def test_randomization_is_seeded_unique_and_preserves_every_requirement(tmp_path):
    runner, _, spec, _ = prepared_runner(tmp_path)
    bundle = make_bundle(spec, seed=1729, count=10)
    assert bundle == make_bundle(spec, seed=1729, count=10)
    assert bundle != make_bundle(spec, seed=1730, count=10)
    texts = [item.requirements for item in bundle.variants]
    assert len(set(texts + [render_requirements(spec)])) == 11
    statements = [spec["name"], spec["objective"]]
    for field in ("acceptance_criteria", "connectivity_requirements", "security_requirements", "architectural_requirements"):
        statements.extend(spec[field])
    for text in texts:
        assert all(text.count(statement) == 1 for statement in statements)
    assert runner.plan(["NET-11"])["schedule"] == runner.plan(["NET-11"])["schedule"]
    with_components = deepcopy(spec)
    with_components["required_components"] = {
        "private_network": "An isolated network with no public endpoints.",
        "private_dns": "Private resolution for workloads.",
    }
    with_components["architectural_requirements"] = ["Keep DNS and addressing consistent."]
    for variant in make_bundle(with_components, seed=1729, count=10).variants:
        text = variant.requirements
        assert text.count("private network: An isolated network with no public endpoints.") == 1
        assert text.count("private dns: Private resolution for workloads.") == 1
        assert text.count("Keep DNS and addressing consistent.") == 1


def test_missing_stale_or_tampered_bundles_fail_before_generation(tmp_path):
    runner, prompts, spec, path = prepared_runner(tmp_path)
    path.unlink()
    with pytest.raises(ValueError, match="Missing robustness bundle"):
        runner.plan(["NET-11"])
    changed = deepcopy(spec)
    changed["objective"] += " Changed."
    write_bundle(path, make_bundle(changed, seed=1729, count=2))
    with pytest.raises(ValueError, match="Stale or modified"):
        runner.plan(["NET-11"])
    assert prompts == []
    with pytest.raises(ValueError, match="positive variant"):
        make_bundle(spec, seed=1, count=0)


def test_robustness_execution_preserves_pairing_budget_resume_and_summary(tmp_path):
    runner, prompts, _, _ = prepared_runner(tmp_path)
    plan = runner.plan(["NET-11"])
    assert len(plan["schedule"]) == 3
    assert plan["maximum_generation_requests"] == 9
    assert {job["variant_id"] for job in plan["schedule"]} == {"original", "random-001", "random-002"}
    manifest = runner.run(["NET-11"])
    assert len(prompts) == 3
    assert len(set(prompts)) == 3
    for trial in manifest["trials"]:
        a = trial["conditions"]["one_shot"]
        b = trial["conditions"]["tool_feedback"]
        assert a["candidates"] == b["candidates"]
        assert a["accepted"] is None
    summary = manifest["summary"]["targets"]["azure-bicep"]
    assert len(summary["variants"]) == 3
    robust = summary["robustness"]["models"][runner.config.llm.model_name]
    assert robust["original_units"] == 1
    assert robust["variants"]["random-001"]["paired_units"] == 1
    assert robust["variants"]["random-001"]["conditions"]["one_shot"]["paired_pass_rate_difference"] == 0
    directory = Path(manifest["output_directory"])
    assert runner.run(["NET-11"], resume_from=directory) == manifest
    altered = read_checkpoint(directory)
    altered["manifest"]["trials"][0]["variant_id"] = "random-999"
    save_checkpoint(directory, altered["manifest"], altered["calls"])
    with pytest.raises(ValueError, match="complete prefix"):
        read_checkpoint(directory)


def test_robustness_deltas_do_not_count_variants_as_independent_scenarios(tmp_path):
    runner, _, _, _ = prepared_runner(tmp_path)
    manifest = runner.run(["NET-11"])
    records = manifest["trials"]
    original = next(t for t in records if t["variant_id"] == "original")
    perturbed = next(t for t in records if t["variant_id"] == "random-001")
    perturbed["conditions"]["one_shot"]["visible_checks_passed"] = False
    value = summarize_trials(records, seed=1, samples=10)["targets"]["azure-bicep"]["robustness"]
    delta = value["models"][original["model"]]["variants"]["random-001"]["conditions"]["one_shot"]
    assert delta["paired_pass_rate_difference"] == -1
    assert delta["changed_outcomes"] == 1


def test_variant_identity_is_preserved_in_operational_retry(tmp_path):
    def failed(_):
        raise RuntimeError("offline fixture outage")
    runner, _, _, _ = prepared_runner(tmp_path, client=failed)
    manifest = runner.run(["NET-11"])
    directory = Path(manifest["output_directory"])
    runner.clients[runner.config.llm.model_name] = lambda _: "param test string = 'ok'\n"
    preview = retry_trial(runner, directory, 1)
    assert preview["job"]["variant_id"] == manifest["trials"][0]["variant_id"]
    result = retry_trial(runner, directory, 1, execute=True)
    assert result["trials"][0]["variant_id"] == preview["job"]["variant_id"]


def test_offline_bundle_command_previews_then_writes_without_generation(tmp_path, capsys):
    runner, _, _, path = prepared_runner(tmp_path)
    config = tmp_path / "config.yaml"
    runner.config.experiment.experiment_phase = "main"
    runner.config.experiment.main_scenarios = ["NET-11"]
    runner.config.save_yaml(str(config))
    path.unlink()
    args = ["--workspace", str(tmp_path), "--config", str(config)]
    assert main(args) == 0
    preview = json.loads(capsys.readouterr().out)
    assert preview["paid_execution"] is False
    assert not path.exists()
    assert main(args + ["--write"]) == 0
    assert path.is_file()
    text = path.read_text(encoding="utf-8")
    saved = yaml.safe_load(text)
    assert RobustnessBundleDTO.from_dict(saved) == make_bundle(
        runner.plan(["NET-11"])["scenarios"]["NET-11"]["specification"], seed=1729, count=2,
    )
    assert path.suffix == ".yaml"
    assert "requirements: |" in text
    assert set(saved) == {"schema_version", "protocol", "scenario_id", "seed", "variants"}
    assert all(set(item) == {"variant_id", "requirements"} for item in saved["variants"])
    assert len(load_variants(tmp_path, runner.plan(["NET-11"])["scenarios"]["NET-11"]["specification"], seed=1729, count=2)) == 3
    assert main(args + ["--write"]) == 0
    assert path.read_text(encoding="utf-8") == text


def test_edited_yaml_is_rejected_without_overwriting_or_generating(tmp_path, capsys):
    runner, prompts, spec, path = prepared_runner(tmp_path)
    bundle = make_bundle(spec, seed=1729, count=2)
    bundle = replace(bundle, variants=[
        replace(bundle.variants[0], requirements=bundle.variants[0].requirements + "An unexpected extra requirement.\n"),
        *bundle.variants[1:],
    ])
    write_bundle(path, bundle)
    before = path.read_bytes()
    with pytest.raises(ValueError, match="Stale or modified"):
        runner.plan(["NET-11"])
    config = tmp_path / "config.yaml"
    runner.config.experiment.experiment_phase = "main"
    runner.config.experiment.main_scenarios = ["NET-11"]
    runner.config.save_yaml(str(config))
    with pytest.raises(SystemExit) as error:
        main(["--workspace", str(tmp_path), "--config", str(config), "--write"])
    assert error.value.code == 2
    assert "Refusing to overwrite" in capsys.readouterr().err
    assert path.read_bytes() == before and prompts == []


def test_invalid_yaml_fails_explicitly_without_generation(tmp_path, capsys):
    runner, prompts, _, path = prepared_runner(tmp_path)
    path.write_text("variants: [\n", encoding="utf-8")
    config = tmp_path / "config.yaml"
    runner.config.experiment.experiment_phase = "main"
    runner.config.experiment.main_scenarios = ["NET-11"]
    runner.config.save_yaml(str(config))
    with pytest.raises(SystemExit) as error:
        main(["--workspace", str(tmp_path), "--config", str(config), "--write"])
    assert error.value.code == 2
    assert "Robustness preparation failed" in capsys.readouterr().err
    assert prompts == []


@pytest.mark.parametrize("change", [
    {"seed": True},
    {"variants": [{"variant_id": "random-001", "requirements": 42}]},
    {"variants": []},
    {"unexpected": "field"},
])
def test_invalid_bundle_dto_data_blocks_planning_before_generation(tmp_path, change):
    runner, prompts, spec, path = prepared_runner(tmp_path)
    raw = asdict(make_bundle(spec, seed=1729, count=2))
    raw.update(change)
    path.write_text(yaml.safe_dump(raw), encoding="utf-8")
    with pytest.raises(ValueError, match="Robustness"):
        runner.plan(["NET-11"])
    assert prompts == []
