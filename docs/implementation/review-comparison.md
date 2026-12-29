# Recorded A/B review comparison

This read-only tool extends [review validation](review-validation.md). It
accepts exactly one A and one B schema-version-1 subnet semantics record,
validates their packet/input bindings, and compares their original labels.

```powershell
python -m network_simulation.review_comparison --root . --packet <packet.json> --review <review-A.json> --review <review-B.json>
```

Add `--require-complete` to reject incomplete records. By default, partial
records are allowed and the report is marked `provisional` unless both are
completed. A `not_reviewed` record cannot already contain judgments.
Duplicate slots or identical nonblank reviewer IDs fail; distinct IDs do not
authenticate different people or establish their independence.

## Output contract

Success writes version-1 `subnet_review_comparison` JSON to stdout:

- Packet and original review SHA-256 digests, recorded IDs and statuses.
- Separate `entries`, `properties` and `controls` populations, each with
  item-level A/B labels, total, jointly reviewed, agreements, disagreements,
  pending, per-slot missing counts, jointly reviewed label marginals, raw
  agreement and nominal Cohen's kappa.
- `overall` labels are reported separately and never added to those samples.
- A `follow_up_queue` retaining disagreements, pending items, and agreed
  `needs_revision` or `unresolved` judgments. It proposes no resolution.

`null` is unreviewed, not agreement. `unresolved` is a recorded nominal
assessment category, not missing data. Raw agreement and kappa use only
jointly nonnull labels. Kappa is `(observed - expected) / (1 - expected)`,
using the joint sample's label marginals. With no joint sample, both
statistics are null; with constant identical marginals, kappa is null even
when raw agreement is 1. `kappa_undefined_reason` explains either case.
Correlated properties and controls are never pooled with entry-level units.

Malformed input, missing files, changed pinned inputs, mismatched packet
revisions and invalid records write an error to stderr and exit 2 without a
success report. Comparison differences themselves are valid output (exit 0).
Inputs are not rewritten. Packet/review digests are checked for changes
during comparison, but this is not a transactional filesystem snapshot.

## Trust and scope

Supply trusted packet and review revisions. Structural consistency does not
verify source-evidence assertions, expertise, independence or semantic truth.
The output is pre-adjudication accounting, not candidate accuracy, consensus,
policy approval, authorization to score, or a statistical independence claim.
No actual review records or generated reports are shipped or committed.

Focused synthetic checks:

```powershell
python -m pytest tests\test_review_validation.py tests\test_review_comparison.py -q
python -m ruff check src\network_simulation\review_comparison.py tests\test_review_comparison.py
```

The matching GitHub Actions workflow runs tests, lint and CLI help on
Windows and Linux, using read-only repository permissions and no secrets.
