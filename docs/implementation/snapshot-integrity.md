# Evaluation snapshot integrity

This tool verifies a recorded snapshot's byte bindings. It does not create an
approval, verify anyone's authority, perform evaluation, or authorize scoring.
It reuses the [review validator](review-validation.md).

```powershell
python -m network_simulation.snapshot_integrity --root . --snapshot <snapshot.json>
```

## Snapshot schema

Version 1 uses this shape (placeholder digests must be replaced with actual
lowercase SHA-256 values):

```json
{
  "schema_version": 1,
  "record_kind": "evaluation_snapshot",
  "snapshot_id": "synthetic-v1",
  "packet": {"path": "packet.json", "sha256": "<digest>"},
  "reviews": [],
  "approval": null
}
```

`packet` is a version-1 subnet semantics review packet. Its pinned inputs
bind adapter, policy manifests, reference packets, control files and other
declared code/policy bytes. Every digest, count and membership check from
review validation applies. Complete file inventories must come from a trusted
packet; this tool cannot discover undeclared dependencies automatically.

`reviews` contains zero to two `{path, sha256}` references, with distinct
resolved paths and unique A/B slots. Paths inside this snapshot are relative
to `--root`, not its own directory, and must resolve to existing files inside
that root. Windows and forward-slash relative paths are supported. Each
review's own packet reference follows the review validator's rules.

`approval` is null for a pending snapshot, or another `{path, sha256}`
reference. Add `--require-recorded-approval` to reject a pending snapshot.
The referenced version-1 `evaluation_scope_approval` record requires:

- `packet_sha256` and `review_sha256: {"A": "...", "B": "..."}` matching
  the exact packet and both complete original reviews.
- Nonblank `approver_id`, `approved_at` and `rationale`, recorded as metadata.
- Nonempty, unique `approved_unit_ids` drawn from the packet.
- `exclusions`, a list of `{unit_id, reason}` accounting for every remaining
  unit exactly once, with nonblank reasons.

This bounded schema supports only scopes where both completed reviewers
record `adequate` on every included entry and its properties, and on every
control family. Identical reviewer IDs fail. Overall labels are retained in
the original records but do not override the explicit partial scope.
Nonadequate control findings or scoped disagreements cannot be overridden
by an approval file. Adjudication imports are not supported in version 1;
preserve original judgments and obtain the appropriate independently reviewed
revision rather than editing them to make a snapshot pass.

## Output and limitations

Success exits 0 and prints `evaluation_snapshot_integrity` JSON with
`integrity: "passed"`, verified digests, review status and any recorded scope.
It always includes `scoring_authorized: false`; recorded authority is
explicitly unverified. Failure exits 2, writes an error to stderr, and emits
no success report.

A changed adapter, policy, control or packet invalidates its byte binding.
A new packet digest does not refresh old reviews or approvals automatically.
Files are never rewritten; no model, cloud or network calls are made.
Digest consistency is not authorship authentication, semantic correctness or
independence. Use trusted records and a stable filesystem; the final
packet/review checks are not a transactional filesystem snapshot.
No actual snapshots, approvals, human records or study results are shipped.

Focused synthetic checks run on Windows and Linux in read-only CI:

```powershell
python -m pytest tests\test_review_validation.py tests\test_snapshot_integrity.py -q
python -m ruff check src\network_simulation\snapshot_integrity.py tests\test_snapshot_integrity.py
```
