"""Offline reference similarity; never a correctness or acceptance validator."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from collections import Counter, defaultdict
from datetime import UTC, datetime
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path
from typing import Any

from network_simulation.robustness import digest
from network_simulation.scenario_targets import TARGETS
from network_simulation.study_state import (
    atomic_json,
    evidence_path,
    execution_lock,
    read_checkpoint,
)

CODEBERT_ID = "microsoft/codebert-base"
CODEBERT_REVISION = "3b0952feddeffad0063f274080e3c23d75e7eb39"
MODEL_FILES = (
    "config.json", "merges.txt", "vocab.json", "tokenizer_config.json",
    "special_tokens_map.json", "pytorch_model.bin",
)
METRICS = ("exact_match", "token_bleu", "codebert_cosine")


def file_digest(path: Path) -> str:
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def setup_codebert(directory: Path) -> dict[str, Any]:
    try:
        from huggingface_hub import snapshot_download
    except ImportError as error:
        raise ValueError("Install the codebert extra: python -m pip install -e .[codebert]") from error
    directory = directory.resolve()
    snapshot_download(
        CODEBERT_ID, revision=CODEBERT_REVISION, local_dir=directory,
        allow_patterns=list(MODEL_FILES),
    )
    metadata = {
        "model_id": CODEBERT_ID, "revision": CODEBERT_REVISION,
        "files": {name: file_digest(directory / name) for name in MODEL_FILES},
    }
    atomic_json(directory / "model-provenance.json", metadata)
    return metadata


class CodeBertSimilarity:
    def __init__(self, directory: Path) -> None:
        try:
            import torch
            from transformers import AutoModel, AutoTokenizer
        except ImportError as error:
            raise ValueError("Install the codebert extra: python -m pip install -e .[codebert]") from error
        directory = directory.resolve()
        provenance = json.loads((directory / "model-provenance.json").read_text(encoding="utf-8"))
        if not isinstance(provenance, dict):
            raise TypeError("CodeBERT provenance must be a JSON object.")
        if (
            provenance.get("model_id") != CODEBERT_ID
            or provenance.get("revision") != CODEBERT_REVISION
            or provenance.get("files") != {name: file_digest(directory / name) for name in MODEL_FILES}
        ):
            raise ValueError("CodeBERT provenance or file hashes changed; rerun --setup-codebert.")
        self.torch = torch
        self.tokenizer = AutoTokenizer.from_pretrained(
            directory, local_files_only=True, trust_remote_code=False,
        )
        self.model = AutoModel.from_pretrained(
            directory, local_files_only=True, trust_remote_code=False,
            use_safetensors=False, weights_only=True,
        ).to("cpu").eval()
        self.cache: dict[str, Any] = {}
        self.metadata = {
            **provenance, "torch": version("torch"), "transformers": version("transformers"),
            "pooling": "Mean of all non-special token embeddings over contiguous non-overlapping 510-token chunks; L2 normalization; CPU/eval.",
            "range": [-1, 1], "reference_aggregation": "maximum cosine across approved references",
        }

    def embed(self, text: str) -> Any:
        key = digest(text)
        if key in self.cache:
            return self.cache[key]
        tokens = self.tokenizer.encode(text, add_special_tokens=False, truncation=False, verbose=False)
        if not tokens:
            raise ValueError("CodeBERT cannot embed empty source.")
        total = None
        for offset in range(0, len(tokens), 510):
            chunk = tokens[offset:offset + 510]
            inputs = self.tokenizer.prepare_for_model(
                chunk, return_tensors="pt", prepend_batch_axis=True, verbose=False,
            )
            special_tokens = self.tokenizer.get_special_tokens_mask(
                inputs["input_ids"][0].tolist(), already_has_special_tokens=True,
            )
            mask = self.torch.tensor(special_tokens) == 0
            with self.torch.inference_mode():
                hidden = self.model(**inputs).last_hidden_state[0]
                summed = hidden[mask].sum(dim=0)
            total = summed if total is None else total + summed
        if total is None or not self.torch.isfinite(total).all() or total.norm().item() == 0:
            raise ValueError("CodeBERT produced an invalid embedding.")
        normalized = total / total.norm()
        self.cache[key] = normalized
        return normalized

    def score(self, candidate: str, references: list[str]) -> float:
        embedding = self.embed(candidate)
        value = max(self.torch.dot(embedding, self.embed(reference)).item() for reference in references)
        if not math.isfinite(value):
            raise ValueError("CodeBERT produced a non-finite similarity.")
        return max(-1.0, min(1.0, value))


def load_references(
    root: Path, scenario_id: str, target: str, specification_sha256: str,
) -> tuple[list[str], dict[str, Any]]:
    if re.fullmatch(r"NET-\d{2}", scenario_id) is None or target not in TARGETS:
        raise ValueError("References require a NET-XX scenario ID and supported target.")
    folder = root / scenario_id / target
    if not folder.resolve().is_relative_to(root.resolve()):
        raise ValueError("Reference directory resolves outside its root.")
    manifest_path = folder / "reference.json"
    if not manifest_path.is_file():
        return [], {"status": "missing_reference", "manifest": str(manifest_path)}
    if not manifest_path.resolve().is_relative_to(folder.resolve()):
        raise ValueError("Reference manifest resolves outside its reference folder.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if not isinstance(manifest, dict):
        raise TypeError(f"Reference manifest must be an object: {manifest_path}")
    review = manifest.get("review")
    sources = manifest.get("sources")
    if (
        manifest.get("schema_version") != 1
        or manifest.get("scenario_id") != scenario_id
        or manifest.get("target") != target
        or manifest.get("specification_sha256") != specification_sha256
        or not isinstance(review, dict) or review.get("status") != "approved"
        or any(not isinstance(review.get(key), str) or not review[key].strip() for key in ("reviewer", "reviewed_at", "notes"))
        or not isinstance(sources, list) or not sources
    ):
        raise ValueError(f"Reference is unapproved, stale or malformed: {manifest_path}")
    try:
        datetime.fromisoformat(review["reviewed_at"])
    except ValueError as error:
        raise ValueError(f"Reference review date must be ISO 8601: {manifest_path}") from error
    texts = []
    seen = set()
    for source in sources:
        if not isinstance(source, dict) or not isinstance(source.get("path"), str) or not source["path"]:
            raise ValueError(f"Invalid source entry: {manifest_path}")
        relative = Path(source["path"])
        path = (folder / relative).resolve()
        suffix = ".bicep" if target == "azure-bicep" else ".tf"
        if (
            relative.is_absolute() or not path.is_relative_to(folder.resolve())
            or path.suffix != suffix or path in seen
        ):
            raise ValueError(f"Reference source must be a unique {suffix} file inside {folder}.")
        seen.add(path)
        if file_digest(path) != source.get("sha256"):
            raise ValueError(f"Reference source hash mismatch: {path}")
        text = path.read_text(encoding="utf-8")
        if not text.strip():
            raise ValueError(f"Reference source is empty: {path}")
        texts.append(text)
    return texts, {
        "status": "approved", "manifest": str(manifest_path),
        "manifest_sha256": file_digest(manifest_path), "metadata": manifest,
    }


def score_source(
    candidate: str, references: list[str], codebert: CodeBertSimilarity | None = None,
) -> dict[str, Any]:
    try:
        from sacrebleu.metrics import BLEU
    except ImportError as error:
        raise ValueError("Install metrics dependencies: python -m pip install -e .[metrics]") from error
    if not candidate.strip() or not references or any(not reference.strip() for reference in references):
        raise ValueError("Similarity requires nonempty candidate and reference sources.")
    def tokenize(text: str) -> str:
        return " ".join(re.findall(r"\w+|[^\w\s]", text))
    bleu = BLEU(tokenize="none", smooth_method="exp", effective_order=True)
    return {
        "exact_match": {"status": "scored", "value": int(candidate in references)},
        "token_bleu": {
            "status": "scored",
            "value": bleu.sentence_score(tokenize(candidate), [tokenize(text) for text in references]).score / 100,
        },
        "codebert_cosine": (
            {"status": "scored", "value": codebert.score(candidate, references)}
            if codebert else {"status": "not_configured", "value": None}
        ),
    }


def summarize_scores(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[tuple[str, str, str, str], list[dict[str, Any]]] = defaultdict(list)
    for record in records:
        for arm, scores in record["conditions"].items():
            groups[(record["target"], record["model"], record["variant_id"], arm)].append(scores)
    return [
        {
            "target": key[0], "model": key[1], "variant_id": key[2], "condition": key[3],
            "trials": len(values),
            "metrics": {
                name: {
                    "scored": sum(value[name]["status"] == "scored" for value in values),
                    "mean_scored_only": (
                        sum(value[name]["value"] for value in values if value[name]["status"] == "scored")
                        / sum(value[name]["status"] == "scored" for value in values)
                        if any(value[name]["status"] == "scored" for value in values) else None
                    ),
                    "statuses": dict(Counter(value[name]["status"] for value in values)),
                } for name in METRICS
            },
        } for key, values in sorted(groups.items())
    ]


def evaluate_run(
    run: Path, references_root: Path, *, codebert: CodeBertSimilarity | None = None,
) -> dict[str, Any]:
    run = run.resolve()
    with execution_lock(run):
        return _evaluate_run(run, references_root.resolve(), codebert=codebert)


def _evaluate_run(
    run: Path, references_root: Path, *, codebert: CodeBertSimilarity | None,
) -> dict[str, Any]:
    try:
        sacrebleu_version = version("sacrebleu")
    except PackageNotFoundError as error:
        raise ValueError("Install metrics dependencies: python -m pip install -e .[metrics]") from error
    references_root = references_root.resolve()
    checkpoint = read_checkpoint(run)
    checkpoint_hash = digest(json.dumps(checkpoint, sort_keys=True, ensure_ascii=False))
    manifest = checkpoint["manifest"]
    if (
        manifest.get("status") not in ("completed", "completed_with_operational_failures")
        or len(manifest["trials"]) != len(manifest["schedule"]) or not manifest["trials"]
    ):
        raise ValueError("Secondary metrics require a completed, fully checkpointed execution.")
    ledger = {call["directory"]: call for call in checkpoint["calls"]}
    if len(ledger) != len(checkpoint["calls"]):
        raise ValueError("Duplicate candidate directories in request ledger.")
    references_cache = {}
    source_cache = {}
    records = []
    for trial in manifest["trials"]:
        scenario_id = trial["scenario_id"]
        target = trial.get("target", "azure-bicep")
        key = (scenario_id, target)
        if key not in references_cache:
            references_cache[key] = load_references(
                references_root, scenario_id, target,
                manifest["scenarios"][scenario_id]["specification_sha256"],
            )
        references, reference_evidence = references_cache[key]
        record = {
            "scenario_id": scenario_id, "target": target, "model": trial["model"],
            "repetition": trial["repetition"], "variant_id": trial.get("variant_id", "original"),
            "specification_sha256": trial["specification_sha256"],
            "requirements_sha256": trial["requirements_sha256"],
            "reference": reference_evidence, "conditions": {},
        }
        for arm, condition in trial["conditions"].items():
            last = condition["candidates"][-1]
            call = ledger.get(last)
            if call is None or call["model"] != trial["model"]:
                raise ValueError("Final candidate lacks matching request-ledger evidence.")
            if condition["generation_failed"] != (call["status"] == "generation_failed"):
                raise ValueError("Generation outcome disagrees with final candidate evidence.")
            if call["status"] == "generation_failed" or not references:
                status = "generation_failed" if call["status"] == "generation_failed" else "missing_reference"
                scores = {name: {"status": status, "value": None} for name in METRICS}
            else:
                cache_key = (last, key)
                if cache_key not in source_cache:
                    source = evidence_path(run, manifest, last) / TARGETS[target]["file"]
                    text = source.read_text(encoding="utf-8")
                    if digest(text) != call.get("template_sha256"):
                        raise ValueError(f"Candidate source hash mismatch: {source}")
                    source_cache[cache_key] = score_source(text, references, codebert)
                scores = source_cache[cache_key]
            record["conditions"][arm] = {
                "candidate_directory": last, "candidate_sha256": call.get("template_sha256"),
                "generation_status": call["status"], **scores,
            }
        records.append(record)
    return {
        "schema_version": 1, "protocol": "offline-reference-similarity-v1",
        "source_run": str(run), "source_checkpoint_sha256": checkpoint_hash,
        "checkpoint_hash_encoding": "SHA-256 of authoritative checkpoint serialized as JSON, sort_keys=True, ensure_ascii=False; includes recovery checkpoints",
        "created_at_utc": datetime.now(UTC).isoformat(),
        "scope": "Exploratory similarity only, not semantic equivalence, security, requirement satisfaction, or native-validation success. References never enter generation prompts.",
        "metrics": {
            "exact_match": "Exact text after universal-newline decoding; maximum across approved references.",
            "token_bleu": {
                "implementation": "sacrebleu", "version": sacrebleu_version,
                "tokenizer": r"Unicode \w+|[^\w\s]; includes comments, strings and identifiers; no AST/parser",
                "order": 4, "smoothing": "exp", "effective_order": True, "range": [0, 1],
                "reference_aggregation": "standard multi-reference clipped n-gram BLEU",
            },
            "codebert_cosine": codebert.metadata if codebert else {"status": "not_configured"},
            "codebleu": {
                "status": "unsupported",
                "reason": "Bicep and Terraform/HCL are not supported by the selected CodeBLEU implementation; token_bleu is a lexical alternative, not CodeBLEU or a structural/semantic score.",
            },
        },
        "records": records, "strata": summarize_scores(records),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path)
    parser.add_argument("--references", type=Path, default=Path("experiments") / "expected_results")
    parser.add_argument("--output", type=Path, help="New report file outside the source run; existing evidence is never overwritten.")
    parser.add_argument("--codebert-local", type=Path)
    parser.add_argument("--setup-codebert", type=Path, help="Download the pinned public model only; does not score or send source code.")
    args = parser.parse_args(argv)
    try:
        if args.setup_codebert:
            if args.run or args.output or args.codebert_local:
                parser.error("--setup-codebert is a separate offline-preparation operation.")
            print(json.dumps(setup_codebert(args.setup_codebert), indent=2))
            return 0
        if not args.run or not args.output:
            parser.error("Scoring requires --run and --output.")
        output = args.output.resolve()
        if output.exists() or output.is_relative_to(args.run.resolve()):
            raise ValueError("Choose a new report path outside the source run to preserve experiment evidence.")
        codebert = CodeBertSimilarity(args.codebert_local) if args.codebert_local else None
        report = evaluate_run(args.run, args.references, codebert=codebert)
        output.parent.mkdir(parents=True, exist_ok=True)
        atomic_json(output, report)
        print(json.dumps({"report": str(output), "trials": len(report["records"]), "paid_execution": False}))
        return 0
    except (OSError, ValueError, RuntimeError, TypeError) as error:
        parser.exit(2, f"Secondary metrics failed: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
