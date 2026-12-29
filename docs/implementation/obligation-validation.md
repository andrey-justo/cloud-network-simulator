# Frozen obligation-register validation

`network_simulation.obligation_validation` is a standalone standard-library,
read-only structural validator and frozen-register diff. It does not import the
exporter, load research runs, execute policies, generate approvals, or modify
inputs. Check links are **not reviewed semantic coverage or satisfaction**.

## Strict register schema (version 1)

The accepted shape matches `intent_coverage.audit` and
`reference_corpus.obligations`:

- Root keys, all required: `schema_version` (integer `1`), `scope` (nonempty
  string), `classification_revision` (lowercase 64-character SHA256), `bindings`,
  `totals`, `by_target`, `by_field`, `unlinked_by_primary_evidence`.
- `bindings`: nonempty array of unique `(scenario_id, target)` objects. Both
  identifiers are nonempty strings; no fixed scenario naming, target set, or
  global denominator such as 1,266 is assumed.
- Each binding has exactly `scenario_id`, `target`, `review_status`,
  `manifest_sha256`, `policy_sha256`, and `obligations`. Status is a recorded
  nonempty string, deliberately opaque: draft and future status vocabularies
  remain readable, but no status is interpreted as approval. Both hashes must
  be lowercase SHA256 strings.
- Each obligation has exactly `id`, `field`, `requirement`, `check_ids`,
  `primary_evidence`; optionally `index`. The actual exporter omits `index`.
  The `objective` field has ID `objective` (exactly one per binding).
  `required_components` uses `component-N`. The other fields use `FIELD-N`:
  `acceptance_criteria`, `connectivity_requirements`, `security_requirements`,
  `architectural_requirements`. `N` is a positive decimal integer without
  leading zeros. Optional `index` must equal that integer; it is not allowed
  on the objective. Contiguous numbering is not assumed.
- Requirement quotes must be nonempty strings and are compared byte-for-byte
  after JSON decoding (no trimming, normalization, or paraphrasing).
- Evidence classes: `static`, `relationship`, `resolved_values`, `behavioral`,
  `expert_review`, `overlapping_objective`. Classification revision is an
  opaque recorded hash, not independently recomputed from absent source data.
- `check_ids` is an array of nonempty strings, possibly empty. Each check can
  occur only once per binding, including across obligations.
- Obligation IDs cannot repeat within a binding. Stable diff identity is
  `(scenario_id, target, field, id)`; identities may repeat across bindings.
- Summaries must equal recalculated counts. `totals` aggregates `by_target`;
  target counts include `bindings`, `entries`, `checks`, `linked`, `unlinked`;
  field counts exclude `bindings`. `linked` counts entries with any links,
  not checks or semantic coverage. Evidence-gap counts include only unlinked
  entries. Exporter-style absent zero-valued counters are accepted; unknown
  counter categories and inconsistent grouping keys are rejected.

Unknown object keys, wrong shapes/types, JSON duplicate keys, nonfinite JSON
constants, booleans/floats substituted for integers, malformed hashes, duplicate
bindings/obligations/check links, and inconsistent summaries fail validation.
Array ordering is not part of identity; check links are compared as sets.

## Required pinned check catalogs

A register does not define the checks to which it links. Each side requires an
**independently prepared and pinned** UTF-8 JSON catalog:

```json
{
  "schema_version": 1,
  "bindings": [
    {
      "scenario_id": "SYNTHETIC-1",
      "target": "synthetic-target",
      "manifest_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "policy_sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "checks": [
        {"id": "check-1", "requirement_quote": "router: one"}
      ]
    }
  ]
}
```

These are the exact catalog keys. Bindings must match the corresponding
register exactly, with matching manifest and policy digests. Both hashes have
the same SHA256 syntax rules. Check IDs must be unique within a binding;
`checks` may be empty. Every linked ID must exist, every catalog check must be
linked exactly once, and its quote must equal its obligation quote exactly.
The SHA256 command-line pin verifies the **raw catalog file bytes**.

The caller must extract catalogs from trusted policy snapshots and verify their
recorded manifest/policy digests independently. A matching catalog pin authenticates
only the supplied catalog bytes, not its provenance or the absent policy content.
Never synthesize a catalog from the register: that cannot detect broken links.
The tool intentionally does not copy, discover, or generate catalogs.
The Python `validate_register(register, catalog)` API checks decoded structures;
callers using it directly must perform their own catalog pin verification.

## CLI and exit codes

Run from the checkout with `PYTHONPATH` pointing explicitly at its `src` directory:

```powershell
$env:PYTHONPATH = "$PWD\src"
python -m network_simulation.obligation_validation `
  --baseline baseline.json --register candidate.json `
  --baseline-catalog baseline-checks.json --baseline-catalog-sha256 <64-hex-pin> `
  --catalog candidate-checks.json --catalog-sha256 <64-hex-pin>
```

For unchanged policies the same pinned catalog can be supplied for both sides.
Use a trusted frozen baseline, not a candidate-generated baseline.

- **0:** both registers/catalogs validate and frozen identities, denominator, and
  exact quotes are preserved.
- **1:** both sides validate structurally, but frozen identity/denominator/quote
  preservation fails. A full JSON diff is still emitted.
- **2:** input/schema/catalog/hash errors, including CLI usage errors. Diagnostics
  go to stderr; no JSON success/diff output is emitted.

Successful comparison writes only JSON to stdout. Additions, removals, exact quote
changes, check-link changes, evidence classification changes, classification
revision changes, review-status changes, policy revisions, and manifest revisions
are separate fields. Equal denominators alone cannot establish preservation:
replacing an identity still fails. Metadata/link changes are reported but do not
alone fail frozen identity/quote preservation; inspect those fields separately.
Review-status differences are records, never fabricated reviewer decisions.

`diff_registers(old, new)` independently validates register structure/summaries,
but does not verify catalogs; use `validate_register` on both sides first, as the
CLI does. Invalid inputs return errors rather than a misleading partial diff.
No cryptographic signature/provenance validation, semantic interpretation of
checks, policy execution, or reviewer-independence assessment is performed.

## Focused synthetic checks

```powershell
python -m pytest tests\test_obligation_validation.py -q
python -m ruff check src\network_simulation\obligation_validation.py tests\test_obligation_validation.py
python -m network_simulation.obligation_validation --help
```

Tests create only synthetic fixtures in pytest `tmp_path`; no frozen artifacts
are consulted. The path-filtered workflow runs these controls on Windows and
Ubuntu with Python 3.11 and read-only repository permissions, without secrets.
