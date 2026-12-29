# Offline decision comparison (version 1)

This standalone, read-only tool compares **supplied** upstream/local decision-stage
records. It does not run OPA, upstream `eval.py`, adapters, subprocesses, generation,
Terraform, or network requests. There is no infrastructure deployment or output-file
option. CI and tests use synthetic fixtures created entirely in `tmp_path`; this
implementation has not established benchmark agreement or policy semantics.

```powershell
$env:PYTHONPATH = "src"
python -m network_simulation.decision_comparison --root . --manifest supplied\manifest.json
```

Success writes one JSON report to stdout (exit 0). Invalid/missing evidence writes
an error to stderr, nothing to stdout, and exits 2. `--help` needs no inputs.
The manifest must resolve inside `--root`; relative CLI arguments resolve from
the current directory. All file references *inside JSON* resolve from `--root`,
not from the manifest or record directory.

## Trust boundaries

Every input, tool artifact, and record must exist locally and match a lowercase
64-hex SHA-256 digest. Absolute/drive/UNC paths, parent traversal, Windows alternate
streams, and symlinks resolving outside the root are rejected. Both slash styles
are accepted for relative references. Hashes are calculated over exact bytes,
including whitespace and line endings, not parsed/reformatted content.

The upstream revision is fixed to
`b75a90b32a9733b17b12cf82535121793cb228e5`. Records must exactly repeat the
manifest's provenance binding, including plan/policy references and digests.
Equal self-reported metadata alone is insufficient: all manifest-bound files and
the record bytes are verified locally before comparison. Missing or pending
evidence, malformed records, and provenance mismatches are **validation errors**,
never automatic exclusions or successes. One invalid task invalidates the run;
no partial report is printed.

These are integrity/structure checks, not authentication or replay. A person able
to replace both bytes and declared digests can fabricate evidence. The tool does
not prove execution, truthful versions, historical membership of a source file in
the named upstream revision, independent authorship, correct findings, or query
existence/Boolean type in a real policy. It never interprets Rego or tool artifacts.
Use trusted acquisition and an immutable evidence directory: containment resolves
symlinks but is not a defense against concurrent filesystem replacement.

Version 1 is designed and tested with synthetic fixtures only. `evidence_kind`
explicitly distinguishes `synthetic_control` from `study`. A study label is
caller-supplied, not proof of study eligibility. Reports keep the groups separate
and offer no pooled agreement or benchmark claim. Even perfect synthetic agreement
is neither semantic approval nor evidence of agreement on real study tasks.

## Exact input schema

All objects have **exactly** the keys specified below: unknown and missing keys
are rejected, as are duplicate JSON keys, non-JSON numeric constants, unsupported
versions, and unknown statuses. JSON documents use UTF-8. `schema_version` is
integer `1`, not Boolean `true`. Nonempty strings must contain non-whitespace.

Definitions:

| Type | Exact fields and constraints |
| --- | --- |
| File | `{"path": <nonempty relative string>, "sha256": <lowercase 64-hex string>}` |
| Tool | File fields plus `"version": <nonempty string>`; opaque supplied version label |
| Binding | `evidence_kind`, `upstream_revision`, `rego_version`, `query`, `inputs`, `tools` |
| Inputs | Exactly `source`, `requirements`, `spec`, `config`, `plan`, `policy`, each a File |
| Tools | Exactly `opa`, `upstream_adapter`, `local_adapter`, each a Tool |
| Task | `task_id` (nonempty string), `unit_ids` (nonempty list of nonempty strings), `binding`, `records` |
| Records | Exactly `upstream` and `local`, each a File referencing a JSON record |

`source` is a supplied upstream source snapshot file. Other provenance roles
must identify their respective supplied evidence files. Source trees, multi-file
policy bundles, or configuration collections must first be captured as immutable
single-file artifacts by the supplier; the tool neither packages nor unpacks them.
Tool artifacts are hashed, never executed. Roles may share a file where appropriate.

`evidence_kind` is `synthetic_control` or `study`; `upstream_revision` is the fixed
revision above. `rego_version` is exactly `v0` or `v1`. `query` is a conservative
named-document reference of the form `data.synthetic.allow`: one or more dot-separated
ASCII identifiers after `data`, starting with a letter/underscore, continuing with
letters/digits/underscores. Reserved Rego keywords and the wildcard `_` are rejected.
Arbitrary expressions, calls, array indexes, and bare `data` are unsupported.
This validates a named-reference syntax, not the policy's semantics.

Manifest:

```json
{
  "schema_version": 1,
  "record_kind": "offline_decision_comparison",
  "tasks": [
    {
      "task_id": "synthetic-task",
      "unit_ids": ["synthetic-task:allow"],
      "binding": {},
      "records": {}
    }
  ]
}
```

The empty `binding`/`records` above are **abbreviations, not valid evidence**;
populate every field from the table using real local files and actual digests.
No runnable benchmark fixtures or study results are committed.
Task IDs must be unique; unit IDs must be globally unique across tasks.
Identity is an opaque string, not an inferred task/requirement mapping.

Each referenced record has exactly:

```json
{
  "schema_version": 1,
  "record_kind": "decision_stage_record",
  "task_id": "synthetic-task",
  "side": "upstream",
  "binding": {},
  "units": [
    {
      "unit_id": "synthetic-task:allow",
      "status": "boolean",
      "decision": true,
      "requirement_findings": {"synthetic-R1": "Supplied finding; not derived from decision."}
    }
  ]
}
```

Again, replace the abbreviated `binding` with the **entire exact** manifest task
binding. For the other record use `"side": "local"`. Each side must contain
exactly the declared unit IDs once; dropping units on both sides is not accepted.
References must match exactly, not just point to byte-equivalent alternative paths.

Unit variants (all require `unit_id`, `status`, and `requirement_findings`):

| Status | Additional exact fields | Meaning |
| --- | --- | --- |
| `boolean` | `decision`: strict JSON Boolean (no `0`/`1`, string, or null) | Supplied successful Boolean result |
| `undefined` | `reason`: nonempty string | Execution reportedly returned no defined decision |
| `error` | `reason`: nonempty string | Supplied execution error |
| `excluded` | `reason`: nonempty string | Explicit supplier exclusion, not an inferred validation failure |

Non-Boolean variants cannot include `decision`; Boolean variants cannot include
`reason`. Pending status is unsupported. `requirement_findings` is an object
mapping nonempty requirement IDs to nonempty supplied strings; `{}` is allowed.
Findings are preserved independently of the decision on every status. They do
not override decisions and are not compared, normalized, validated semantically,
or used to calculate agreement.

## Output and denominator

The JSON report includes `schema_version: 1`,
`record_kind: "offline_decision_comparison_report"`, `validation: "passed"`,
the exact manifest's `manifest_sha256`, a scope disclaimer, `groups`, and `units`.
The manifest digest identifies the pinned task bindings without copying them into
every output row. Retain the supplied manifest and files for audit.

`groups` always contains separate `synthetic_control` and `study` summaries:

- `units`: number of declared unit pairs in this evidence group.
- `counts`: `true_agreement`, `false_agreement`, `disagreement`, `undefined`,
  `execution_error`, and `excluded`, including zero counts.
- `side_status_counts`: exact per-side counts for all four input statuses.
- `jointly_successful_boolean`: pairs with `status: "boolean"` on **both** sides.
- `agreement`: `(true_agreement + false_agreement) / jointly_successful_boolean`,
  or JSON `null` when the denominator is zero. No rounding or fallback denominator.

Each output unit preserves task/unit identity, evidence kind, both complete
supplied unit objects (including findings and reasons), and an `outcomes` list.
A jointly Boolean pair has exactly one outcome: `true_agreement`,
`false_agreement`, or `disagreement`. Otherwise its outcomes list names every
non-Boolean category present: `undefined`, `execution_error`, and/or `excluded`.
Such pairs never enter the agreement denominator. Mixed error/exclusion pairs
increment **both** category counts, so these counts may overlap; per-side counts
preserve the distinction. There is no precedence rule that hides an error behind
an exclusion. No successful validation or numerical ratio constitutes a semantic
approval or benchmark agreement claim.
