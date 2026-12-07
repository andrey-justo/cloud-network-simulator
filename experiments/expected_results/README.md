# Independently reviewed reference artifacts

These references are used **only by offline secondary metrics**, never by
generation, repair, native validation, or acceptance decisions. Similarity is
not semantic equivalence, security, or requirement satisfaction.
No generated artifact is automatically promoted to a reference.

Store one reviewed set per scenario/target:

```text
experiments\expected_results\NET-11\azure-terraform\
  reference.json
  private-network.tf
  alternative-network.tf
```

Each source is a complete standalone candidate, not one part of a multi-file
implementation. Multiple independently reviewed valid implementations are
allowed. References are shared by all presentation variants of the same
scenario, because the requirements are unchanged.

`reference.json` has this schema (illustrative placeholders, not approved data):

```json
{
  "schema_version": 1,
  "scenario_id": "NET-11",
  "target": "azure-terraform",
  "specification_sha256": "<plan.scenarios.NET-11.specification_sha256>",
  "review": {
    "status": "approved",
    "reviewer": "<independent reviewer>",
    "reviewed_at": "<ISO date>",
    "notes": "<requirements checked, native tool/provider versions, limitations>"
  },
  "sources": [
    {"path": "private-network.tf", "sha256": "<SHA-256 of file bytes>"},
    {"path": "alternative-network.tf", "sha256": "<SHA-256 of file bytes>"}
  ]
}
```

Use the resolved specification hash from a study plan, not the hash of the raw
YAML file. Inheritance and target normalization affect the resolved hash.
Use `.bicep` sources for `azure-bicep` and `.tf` for Terraform targets.
Source paths must stay inside their reference folder. Reviewers must check
requirements independently; recording `approved` is an attestation, not an
automated verification performed by this software.

Generate file hashes with PowerShell:

```powershell
(Get-FileHash experiments\expected_results\NET-11\azure-terraform\private-network.tf -Algorithm SHA256).Hash.ToLowerInvariant()
```

Missing manifests yield explicit `missing_reference`/null scores. Existing
unapproved, stale, malformed, empty, or hash-mismatched references cause an
explicit error instead of being silently skipped.
**No reviewed references are supplied yet.** Authoring and independent review
are required before these metrics can produce study scores.

## Metrics and local model setup

Install the declared lexical-metric dependency:

```powershell
.\.venv\Scripts\python.exe -m pip install -e ".[metrics]"
```

For optional CodeBERT, install the larger local CPU inference dependencies and
download the pinned public model:

```powershell
.\.venv\Scripts\python.exe -m pip install -e ".[codebert]"
.\.venv\Scripts\python.exe -m network_simulation.secondary_metrics --setup-codebert .tools\codebert-base
```

Setup downloads only `microsoft/codebert-base` at revision
`3b0952feddeffad0063f274080e3c23d75e7eb39`. It records file hashes; scoring
verifies them and uses local-only loading, no remote model code, CPU/eval,
and PyTorch's weights-only loader. Model scoring sends no candidate or
reference code to any service. Setup needs network access and substantial disk
space for the model plus PyTorch dependencies.

Score a completed checkpoint into a **new report outside the source run**:

```powershell
.\.venv\Scripts\python.exe -m network_simulation.secondary_metrics --run results\<group>\<study-id> --references experiments\expected_results --output reports\secondary-metrics.json
```

Add `--codebert-local .tools\codebert-base` to enable embeddings.
Without that flag, CodeBERT is explicitly `not_configured`, not zero.
An existing output file or an output path inside the source run is rejected.
Original manifests, calls, outcomes, and summaries are not rewritten.
The scorer takes the execution lock to avoid concurrent operational retries.

- **Exact match:** text equality with universal-newline decoding; any approved
  reference may match.
- **Token BLEU:** SacreBLEU 2.5.1, order 4, exponential smoothing, effective order,
  normalized to `[0, 1]`; tokenization is Unicode `\w+|[^\w\s]`. It retains
  comments, strings and identifiers and applies standard multi-reference clipped
  n-gram scoring. This is a lexical alternative, **not CodeBLEU**.
- **CodeBERT cosine:** contiguous non-overlapping chunks of at most 510 content
  tokens; sum all non-special token embeddings, then L2-normalize and take the
  maximum cosine over references (`[-1, 1]`). No trailing source is truncated.
  Embeddings are exploratory: CodeBERT was not trained specifically for
  Bicep/HCL and does not establish semantic equivalence.
- **CodeBLEU:** explicitly `unsupported` for Bicep/HCL in the selected
  [CodeBLEU implementation](https://github.com/k4black/codebleu). No fabricated
  AST/data-flow score or aliasing of BLEU as CodeBLEU.

Reports contain per-condition scores, statuses, reference hashes/review metadata,
model provenance, and source-checkpoint fingerprints. Means are scored-only,
with scored counts and status counts retaining the full trial denominator.
They are stratified by target, model, prompt variant and workflow. Generation
failures, missing references and disabled CodeBERT are never treated as zero.

## Prepared offline comparison of the Sonnet/MAI run

The [comparison protocol](../offline-comparison/sonnet-mai-20261124/protocol.json)
and [coordinator index](../offline-comparison/sonnet-mai-20261124/review-index.json)
cover the full completed corpus: 406 paired units, 812 workflow outcomes and
475 unique reviewable final candidate directories. Four workflow outcomes
correspond to two shared extraction failures; they have no reviewable source.
Intermediate repair candidates are not part of this final-output comparison.

[Independent-review copies](../offline-comparison/sonnet-mai-20261124/reviews/)
contain the frozen requirements, source paths/hashes and empty judgment fields.
Edit these copies, **not the original run**. Review the complete requirements;
the bullet-level findings are only aids. The packet is not guaranteed blinded,
and its coordinator index exposes model and native status. When both arms
share the same source under the same requirements, use a consistent judgment
without treating the source as two independent artifacts.

The [pre-review metric report](../offline-comparison/sonnet-mai-20261124/secondary-metrics-before-review.json)
records missing references explicitly. Local CodeBERT is configured, but no
study similarity scores or human judgments have been produced. Independently
author/review references using the schema above and the frozen specification
hashes in the index. Then run the scoring command recorded in the protocol,
choosing a new report filename. This is an offline extension inspired by the
SBRC paper's distinction between structural and functional criteria, **not**
a reproduction of its Mininet results or proof of operational connectivity.
