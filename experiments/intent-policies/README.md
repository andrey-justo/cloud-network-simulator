# Saved-output IaC intent evaluation

This adapter applies scenario-bound OPA checks to completed Network IaC Harness
outputs. It is inspired by [IaC-Eval](https://github.com/autoiac-project/iac-eval)
at revision `b75a90b32a9733b17b12cf82535121793cb228e5`, not an unmodified
reproduction of its Terraform-plan benchmark. No upstream task policies have
been copied.

Only AWS/Terraform is currently supported. The
[shared Rego library](../../policies/aws/intent-components.rego) and
[scenario mappings](../../src/network_simulation/intent_corpus.py) define partial
checks, not complete scenario acceptance. The original
[NET-11 policy](NET-11/aws-terraform/policy.json) is a separate draft plan policy.
Synthetic regression tests do not constitute independent policy approval.

Generated experiment packets, source snapshots, plans, assessments, and run logs
are intentionally not distributed with these feature changes. They remain local
pending a separately curated research-data release. Commands below require
supplied completed runs and create new output locations.

## Preparation

Install the optional `intent` extra for the pinned `bc-python-hcl2==0.4.3` parser.
Do not install the conflicting `python-hcl2` distribution. OPA is an external
local executable; the adapter does not install it automatically.

```powershell
.\.venv\Scripts\python.exe -m network_simulation.intent_evaluation prepare `
  --run <completed-run> --output <new-packet.json>
```

Preparation inventories saved outputs and binds source, specification,
requirements, and tool context. It does not generate code, assess correctness,
or authorize planning, model calls, or deployment.

## Preferred offline source workflow

```powershell
.\.venv\Scripts\python.exe -m network_simulation.intent_source `
  --packet <prepared-packet.json> --opa .tools\opa\opa.exe `
  --output-directory <new-offline-directory>
```

Draft checks require separately explicit authorization and `--allow-draft`.
The command prepares fresh source-bound manifests with
`evidence_kind: terraform_hcl_source`, parses original HCL, and invokes local
OPA with network builtins disabled. It never invokes Terraform, downloads
providers/modules, authenticates, calls models, or deploys infrastructure.

The parser preserves scalar attributes versus nested blocks. Literals and
direct variable/local aliases are resolved under declared input defaults,
which are assumptions rather than observed deployment inputs. Provider
defaults are not inferred. Functions, arithmetic, templates, indexing, dynamic
blocks, modules, and cloud values remain unknown and are never executed.

Known counts and map keys establish declaration multiplicity; unknown activation
cannot establish presence or universal properties. Direct singleton-VPC
references establish declared relationships without invented cloud IDs.
Containment includes known primary and directly associated secondary CIDRs;
unknown additional ranges or bindings prevent an unsupported negative proof.

Each case persists source facts, unknown paths, exact scopes, hashes, and raw
OPA results. Errors are explicitly recorded as unassessed, never passes.

## Separate supplied-plan workflow

A genuine saved Terraform plan must have matching source-bound provenance.
Do not construct fake plan JSON, resource IDs, or cloud lookup values.

```powershell
.\.venv\Scripts\python.exe -m network_simulation.intent_evaluation evaluate `
  --packet <prepared-packet.json> --case-id <id> --policy <policy.json> `
  --plan <plan.json> --plan-provenance <provenance.json> `
  --opa .tools\opa\opa.exe --output <new-result.json>
```

The policy must match the exact requirement/specification hashes and pinned
tool/provider context. Independent approval is required unless preliminary
draft execution has been explicitly authorized with `--allow-draft`.
Missing labels, undefined queries, invalid provenance, and tool failures are
errors rather than passes.

For corpus plan policies, `network_simulation.intent_corpus prepare` creates
scenario-specific manifests, and `network_simulation.intent_corpus evaluate`
consumes a separately supplied planning report. The
[planning adapter](../../src/network_simulation/intent_planning.py) requires
separate explicit execution authorization. It uses conservative preflight
checks, real Terraform output, and provenance-verified reuse; blocked inputs
remain unassessed. Credential-free planning is not a guarantee of OS network
isolation and may require provider-registry access.

## Interpretation and boundaries

Source and plan evidence have different contracts. Each evaluator rejects the
other kind of manifest; results and denominators must not be pooled.
Policies remain partial drafts until independent review. Component presence
does not establish intended roles, resource bindings, routing, isolation,
encryption, enforcement, or working connectivity. A rule including TCP 443
does not establish HTTPS-only access.

Native validity, source properties, genuine-plan properties, human requirement
review, and runtime behavior are separate endpoints. Whole-requirement
conformance is not inferred from a partial policy pass. Optional authenticated
read-only planning/lookups and deployment-based connectivity, DNS, isolation,
resilience, and failover checks are distinct future work.

Use the [repository skill](../../.github/skills/iac-intent-eval/SKILL.md) for
bounded saved-output evaluation. Do not run upstream generation scripts,
repair frozen source, silently approve policies, or upload source/plan contents
to external model services.
