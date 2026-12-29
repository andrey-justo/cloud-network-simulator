# Read-only review handoff validation

Validate a schema-version-1 `subnet_policy_semantics_review_packet` and
optional `independent_subnet_semantics_review_template` records:

```powershell
python -m network_simulation.review_validation --root . --packet <packet.json> --review <reviewer-A.json> --review <reviewer-B.json>
```

Paths passed on the command line are relative to the working directory unless
absolute. Input paths inside a packet are relative to `--root`; both Windows
and forward-slash relative paths are accepted. Absolute input paths, paths
resolving outside the root, duplicate resolved inputs and missing files fail.
The reviewer record's `packet` path is relative to that record's directory
and must resolve inside it to the supplied packet.

The command verifies all declared input SHA-256 digests, pinned adapter,
policy/reference/control file membership, packet counts, unique identities,
binding coverage and exact reviewer unit/property/control coverage. A review
record must bind the supplied packet's bytes. Supply a trusted packet/template
revision: mutually consistent hashes alone do not authenticate its author.

Blank templates are valid **pending records**, not completed reviews.
Use `--require-complete` with at least one `--review` to require status
`completed`, all adequacy assessments, entry rationale/source evidence,
control rationale/expected findings and recorded reviewer metadata and
independence attestation. Records already marked `completed` receive these
checks even without the flag. Assessments are `adequate`, `needs_revision`
or `unresolved`; `null` is accepted only for noncompleted records.

Exit status is zero for valid structure/integrity and 2 for invalid inputs,
including inaccessible files or malformed JSON. Success writes a JSON summary
to stdout; errors go to stderr. No packet, review, policy or input is modified.
No cloud, model, Terraform, OPA, network or deployment operation is performed.

## Boundaries

- Validating one record does not require or imply that two reviews exist.
- Slot uniqueness does not verify distinct humans, expertise or independence.
- Text fields and source-evidence entries are recorded evidence, not verified
  semantic judgments. The validator does not execute named control functions,
  interpret requirement text or inspect provider semantics.
- Completion is not approval: unresolved or revision-needed findings can be
  structurally complete. No policy approval, scoring authorization,
  adjudication, agreement statistic or candidate result is produced.
- This implementation ships no research packet, real reviewer record,
  candidate source, experiment result, manuscript or LaTeX file. Tests build
  disposable synthetic fixtures at runtime.

Run the focused checks:

```powershell
python -m pytest tests\test_review_validation.py -q
python -m ruff check src\network_simulation\review_validation.py tests\test_review_validation.py
```

The `Review validation` GitHub Actions workflow runs these synthetic controls,
targeted lint and the CLI help check on Windows and Linux with Python 3.11.
It runs for relevant pull-request changes, matching pushes to `main`, or a
manual dispatch. It uses read-only repository permissions and requires no
secrets, research artifacts, reviewer judgments or cloud credentials.
