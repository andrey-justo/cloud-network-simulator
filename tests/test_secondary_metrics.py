import json
import os
import sys
from importlib.metadata import PackageNotFoundError
from pathlib import Path
from types import SimpleNamespace

import pytest
from test_study import make_runner

from network_simulation.secondary_metrics import (
    METRICS,
    CodeBertSimilarity,
    evaluate_run,
    main,
    score_source,
    setup_codebert,
)
from network_simulation.study_state import atomic_json, save_checkpoint

pytest.importorskip("sacrebleu", reason="Install the metrics extra to test optional similarity scoring.")


def fixture(tmp_path, *, client=None, pass_visible=True):
    runner, prompts = make_runner(tmp_path, pass_visible=pass_visible, client=client)
    manifest = runner.run(["NET-01"])
    run = Path(manifest["output_directory"])
    refs = tmp_path / "expected"
    folder = refs / "NET-01" / "azure-bicep"
    folder.mkdir(parents=True)
    text = "param fixture string = 'local mocked generation'\n"
    source = folder / "reference.bicep"
    source.write_text(text, encoding="utf-8")
    reference = {
        "schema_version": 1, "scenario_id": "NET-01", "target": "azure-bicep",
        "review": {"status": "approved", "reviewer": "test fixture only", "reviewed_at": "2026-11-24", "notes": "Synthetic test, not a study reference"},
        "sources": [{"path": source.name}],
    }
    atomic_json(folder / "reference.json", reference)
    return runner, prompts, manifest, run, refs, folder, reference


def test_exact_and_token_bleu_shapes_ranges_and_multiple_references():
    source = "resource group 'Example@2020' = { name: 'x' }\n"
    scores = score_source(source, [source])
    assert scores["exact_match"] == {"status": "scored", "value": 1}
    assert scores["token_bleu"]["value"] == pytest.approx(1)
    assert scores["codebert_cosine"] == {"status": "not_configured", "value": None}
    whitespace = score_source(source.replace(" ", "   "), [source])
    assert whitespace["exact_match"]["value"] == 0
    assert whitespace["token_bleu"]["value"] == pytest.approx(1)
    changed = score_source("resource other 'Unrelated@2030' = { name: 'y' }\n", [source])
    assert 0 <= changed["token_bleu"]["value"] < 1
    assert score_source(source, ["param unrelated bool = true", source])["exact_match"]["value"] == 1
    with pytest.raises(ValueError, match="nonempty"):
        score_source("", [source])


def test_offline_metrics_do_not_modify_evidence_or_send_references_to_prompts(tmp_path):
    _, prompts, _, run, refs, _, _ = fixture(tmp_path)
    checkpoint = (run / "checkpoint.json").read_bytes()
    before_calls = len(prompts)
    report = evaluate_run(run, refs)
    assert len(prompts) == before_calls
    assert (run / "checkpoint.json").read_bytes() == checkpoint
    assert "test fixture only" not in "\n".join(prompts)
    assert report["metrics"]["codebleu"]["status"] == "unsupported"
    assert "sha256" not in json.dumps(report)
    row, = report["records"]
    for arm in row["conditions"].values():
        assert arm["exact_match"]["value"] == 1
    for group in report["strata"]:
        assert group["metrics"]["exact_match"]["mean_scored_only"] == 1
        assert group["metrics"]["codebert_cosine"]["mean_scored_only"] is None


def test_generation_failure_and_missing_reference_are_not_zero_scores(tmp_path):
    def failed(_):
        raise RuntimeError("fixture failure")
    _, _, _, run, refs, folder, _ = fixture(tmp_path, client=failed)
    report = evaluate_run(run, refs)
    assert all(
        values[name] == {"status": "generation_failed", "value": None}
        for values in report["records"][0]["conditions"].values() for name in METRICS
    )
    (folder / "reference.json").unlink()
    assert evaluate_run(run, refs)["records"][0]["reference"]["status"] == "missing_reference"


def test_missing_reference_preserves_denominator_and_null_means(tmp_path):
    _, _, _, run, refs, folder, _ = fixture(tmp_path)
    (folder / "reference.json").unlink()
    report = evaluate_run(run, refs)
    for group in report["strata"]:
        assert group["trials"] == 1
        for metric in group["metrics"].values():
            assert metric["scored"] == 0
            assert metric["mean_scored_only"] is None
            assert metric["statuses"] == {"missing_reference": 1}


def test_missing_optional_dependency_has_an_actionable_error(tmp_path, monkeypatch):
    _, _, _, run, refs, _, _ = fixture(tmp_path)
    def missing(_):
        raise PackageNotFoundError("sacrebleu")
    monkeypatch.setattr("network_simulation.secondary_metrics.version", missing)
    with pytest.raises(ValueError, match="Install metrics dependencies"):
        evaluate_run(run, refs)


@pytest.mark.parametrize("change", ["unapproved", "scenario", "target", "escape", "duplicate", "empty"])
def test_unapproved_or_corrupt_references_fail_explicitly(tmp_path, change):
    _, _, _, run, refs, folder, reference = fixture(tmp_path)
    if change == "unapproved":
        reference["review"]["status"] = "draft"
    elif change == "scenario":
        reference["scenario_id"] = "NET-02"
    elif change == "target":
        reference["target"] = "aws-terraform"
    elif change == "escape":
        reference["sources"][0]["path"] = "..\\outside.bicep"
    elif change == "duplicate":
        reference["sources"] *= 2
    else:
        (folder / "reference.bicep").write_text("")
    atomic_json(folder / "reference.json", reference)
    with pytest.raises(ValueError):
        evaluate_run(run, refs)


def test_incomplete_execution_fails_explicitly(tmp_path):
    runner, _, manifest, run, refs, _, _ = fixture(tmp_path)
    manifest["status"] = "started"
    save_checkpoint(run, manifest, runner.call_ledger)
    with pytest.raises(ValueError, match="completed"):
        evaluate_run(run, refs)


def test_cli_requires_new_separate_output_and_persists_report(tmp_path, capsys):
    _, _, _, run, refs, _, _ = fixture(tmp_path)
    output = tmp_path / "secondary.json"
    args = ["--run", str(run), "--references", str(refs), "--output", str(output)]
    assert main(args) == 0
    assert json.loads(output.read_text())["protocol"] == "offline-reference-similarity-v2"
    with pytest.raises(SystemExit) as error:
        main(args)
    assert error.value.code == 2
    with pytest.raises(SystemExit):
        main(["--run", str(run), "--output", str(run / "summary.json")])


def test_secondary_metrics_stratify_variants_and_reuse_original_references(tmp_path):
    from test_robustness import prepared_runner
    runner, _, _, _ = prepared_runner(tmp_path)
    manifest = runner.run(["NET-11"])
    report = evaluate_run(Path(manifest["output_directory"]), tmp_path / "no-references")
    assert len(report["records"]) == 3
    assert len(report["strata"]) == 6
    assert {row["variant_id"] for row in report["strata"]} == {"original", "random-001", "random-002"}


def test_current_sources_are_scored_without_legacy_reference_hashes(tmp_path):
    _, _, manifest, run, refs, folder, reference = fixture(tmp_path)
    reference["specification_sha256"] = "unused legacy field"
    reference["sources"][0]["sha256"] = "unused legacy field"
    atomic_json(folder / "reference.json", reference)
    text = "param updated bool = true\n"
    candidate = Path(manifest["trials"][0]["conditions"]["one_shot"]["candidates"][-1]) / "template.bicep"
    candidate.write_text(text, encoding="utf-8")
    (folder / "reference.bicep").write_text(text, encoding="utf-8")
    report = evaluate_run(run, refs)
    assert report["records"][0]["conditions"]["one_shot"]["exact_match"]["value"] == 1
    assert "sha256" not in json.dumps(report)


def test_codebert_setup_and_local_loading_need_no_revision_or_hash_manifest(tmp_path, monkeypatch):
    downloads = []
    loads = []
    monkeypatch.setitem(sys.modules, "huggingface_hub", SimpleNamespace(
        snapshot_download=lambda *args, **kwargs: downloads.append((args, kwargs)),
    ))
    metadata = setup_codebert(tmp_path)
    assert len(downloads) == 1
    arguments, options = downloads[0]
    assert arguments == ("microsoft/codebert-base",)
    assert options["local_dir"] == tmp_path.resolve()
    assert "revision" not in options
    assert metadata == {"model_id": "microsoft/codebert-base", "directory": str(tmp_path.resolve())}
    assert not list(tmp_path.iterdir())

    def tokenizer(directory, **kwargs):
        loads.append(("tokenizer", directory, kwargs))
        return object()

    def model(directory, **kwargs):
        loads.append(("model", directory, kwargs))
        return SimpleNamespace(to=lambda device: SimpleNamespace(eval=lambda: object()))

    monkeypatch.setitem(sys.modules, "torch", SimpleNamespace())
    monkeypatch.setitem(sys.modules, "transformers", SimpleNamespace(
        AutoTokenizer=SimpleNamespace(from_pretrained=tokenizer),
        AutoModel=SimpleNamespace(from_pretrained=model),
    ))
    monkeypatch.setattr("network_simulation.secondary_metrics.version", lambda _: "test-version")
    scorer = CodeBertSimilarity(tmp_path)
    assert loads == [
        ("tokenizer", tmp_path.resolve(), {"local_files_only": True, "trust_remote_code": False}),
        ("model", tmp_path.resolve(), {
            "local_files_only": True, "trust_remote_code": False,
            "use_safetensors": False, "weights_only": True,
        }),
    ]
    assert "sha256" not in json.dumps(scorer.metadata)


@pytest.mark.skipif(not os.environ.get("CODEBERT_LOCAL"), reason="Set CODEBERT_LOCAL for local model integration.")
def test_real_local_codebert_scores_identity_and_includes_source_after_token_510(tmp_path):
    model = CodeBertSimilarity(Path(os.environ["CODEBERT_LOCAL"]))
    source = "param location string = 'eastus'\n"
    assert model.score(source, [source]) == pytest.approx(1, abs=1e-5)
    prefix = "// unchanged network requirement\n" * 160
    assert len(model.tokenizer.encode(prefix, add_special_tokens=False)) > 510
    a = model.embed(prefix + "param privateOnly bool = true\n")
    b = model.embed(prefix + "param allowPublicAccess bool = false\n")
    assert not model.torch.equal(a, b)
    assert -1 <= model.score(source, ["param isolated bool = true\n"]) <= 1
    _, _, _, run, refs, _, _ = fixture(tmp_path)
    report = evaluate_run(run, refs, codebert=model)
    assert report["records"][0]["conditions"]["one_shot"]["codebert_cosine"]["value"] == pytest.approx(1, abs=1e-5)
