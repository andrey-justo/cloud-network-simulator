# Seeded prompt-presentation robustness

Robustness mode compares the original requirements with randomized presentations
of exactly the same resolved specification. It does not randomly change CIDRs,
security requirements, targets, semantics, or expected answers, and uses no LLM
to rewrite requirements.

Randomization shuffles requirement sections, list items, and required-component
presentation order, and samples bullet/blank-line formatting. Requirement
wording, headings, scenario name and objective stay unchanged. These are
**presentation perturbations**, not a claim of paraphrase/adversarial robustness.
The random stream is derived from the protocol identifier, scenario ID and
configured seed, independent of model, target and execution order.

## Prepare, inspect, then preview

Set `study.robustness_variants` to the number of randomized variants **in addition
to the original**; `0` (default) preserves ordinary study scheduling.
`study.random_seed` controls the reproducible variants as well as scheduling.

Using [the example configuration](../../configs/robustness-static.yaml):

```powershell
.\.venv\Scripts\python.exe -m network_simulation.robustness --config configs\robustness-static.yaml
.\.venv\Scripts\python.exe -m network_simulation.robustness --config configs\robustness-static.yaml --write
.\.venv\Scripts\python.exe -m network_simulation.main --config configs\robustness-static.yaml --dry-run
```

Preparation is local and makes no generation calls. Bundles are stored as:

```text
scenarios\robustness\NET-11\seed-1729-n2.json
```

The JSON contains protocol/seed, resolved specification hash, original prompt
requirements hash and complete variant texts/hashes. Inspect and version these
alongside the corresponding scenario specifications. Existing different bundles
are never silently overwritten. A modified/stale bundle fails planning before
model generation; archive it deliberately or choose a new seed/count.
The study rejects missing bundles rather than silently regenerating or
substituting original prompts. Changing the algorithm changes its protocol and
frozen implementation fingerprint.

The example selects two scenarios, two targets, one model, one repetition and
two random variants: **12 paired units / 24 workflows**, at most **60 generation
requests** with five attempts. A dry run is mandatory to inspect the actual
selection and budget; preparation does not authorize paid execution.

Within each scenario/target/model/repetition/**variant**, one-shot and
diagnostic-guided refinement still share one initial candidate. The original
and each perturbation get separate initial generations. Variants are paired
perturbations of a scenario, **not independent scenario repetitions**.

## Saved results and monitor

Plans freeze all selected variant text and hashes. Trial/checkpoint/retry
identity includes `variant_id` (`original`, `random-001`, ...). Resume still
checks the frozen plan; changed code, seed, count, source or bundles require a
new run and are never mixed into an older execution. Existing running processes
are not restarted by implementing this mode.

Native-result summaries and the paper exporter separate prompt variants.
Robustness summaries compare each variant with its original within the same
target/model/scenario/repetition, reporting pass-rate differences, changed
outcomes, pair counts, missing originals and operational-error pairs.
Operational failures remain in the denominator; shifts are not automatically
attributable to prompt sensitivity.

The monitor's **Prompt variant** filter defaults to `original`, so its outcome
comparisons do not silently pool perturbations. Execution/token totals still
cover the complete run. The Run form supports the variant count and seed, but
requires the matching pre-generated bundles.

Expected code references belong in
[experiments/expected_results](../../experiments/expected_results/README.md),
never in these prompt bundles. Offline similarity is independent of native
validity and does not control repair stopping or acceptance.
