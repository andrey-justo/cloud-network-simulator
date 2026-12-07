import { createServer } from "node:http";
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import type { AddressInfo } from "node:net";
import type { OutgoingHttpHeaders } from "node:http";
import type { createController } from "./controller.ts";
import { ARMS } from "./client/types.ts";
import type { Arm, SavedRun, Workflow } from "./client/types.ts";
import { errorCode, errorMessage } from "./errors.ts";
import type { ConditionResult, ModelCall, ScheduledTrial, StudyManifest, ValidationReport } from "./study-types.ts";

export { ARMS };

export class MonitorError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 422) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new MonitorError("invalid_manifest", message);
}

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const count = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const number = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const key = (job: ScheduledTrial) => JSON.stringify([job.scenario_id, job.model, job.repetition,job.target ?? "azure-bicep",job.variant_id ?? "original"]);

async function jsonFile(filename: string): Promise<unknown> {
  let contents;
  try {
    contents = await readFile(filename, "utf8");
  } catch (error) {
    throw new MonitorError("artifact_unavailable", `Cannot read ${path.basename(filename)} (${errorCode(error)}).`, 404);
  }
  try {
    return JSON.parse(contents);
  } catch {
    throw new MonitorError("invalid_json", `Cannot parse ${path.basename(filename)}. The writer may be updating it; retry. Persistent errors indicate corrupt data.`, 409);
  }
}

async function executionState(directory: string) {
  const entries = await readdir(directory);
  const candidates = entries.filter(name => name === "checkpoint.json" || /^checkpoint-recovery-[a-f0-9]{32}\.json$/.test(name));
  if (!candidates.length) {
    const filename = await confined(directory, path.join(directory, "manifest.json"));
    return {manifest:validateManifest(await jsonFile(filename)),info:await stat(filename), calls: undefined, recoveryUsed: false};
  }
  const files = await Promise.all(candidates.map(async name => {
    const filename = await confined(directory,path.join(directory,name));
    return {filename,info:await stat(filename)};
  }));
  files.sort((a,b) => b.info.mtimeMs-a.info.mtimeMs || Number(path.basename(a.filename)!=="checkpoint.json")-Number(path.basename(b.filename)!=="checkpoint.json"));
  const latest = files[0];
  const checkpoint = await jsonFile(latest.filename);
  requireValue(object(checkpoint) && checkpoint.schema_version === 1 && Array.isArray(checkpoint.calls), "Invalid execution checkpoint.");
  return {
    manifest:validateManifest(checkpoint.manifest),calls:checkpoint.calls,info:latest.info,
    recoveryUsed:path.basename(latest.filename)!=="checkpoint.json",
  };
}

async function observedStatus(manifest: StudyManifest, directory: string) {
  if (manifest.status !== "started" || !count(manifest.runner_pid) || manifest.runner_pid <= 0) return manifest.status;
  let recordedDirectory;
  try { recordedDirectory = await realpath(manifest.output_directory); }
  catch(error) {
    if (errorCode(error) === "ENOENT") return manifest.status;
    throw error;
  }
  if (recordedDirectory !== await realpath(directory)) return manifest.status;
  try { process.kill(manifest.runner_pid,0); }
  catch(error) {
    if (errorCode(error) === "ESRCH") return "interrupted";
    if (errorCode(error) !== "EPERM") throw error;
  }
  return manifest.status;
}

function relativeId(value: unknown): string {
  if (!text(value) || value.length > 512 || /^[\\/]/.test(value)) {
    throw new MonitorError("invalid_run", "Provide a run directory relative to results.", 400);
  }
  const parts = value.replaceAll("\\", "/").split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || /[<>:"|?*\x00-\x1f]/.test(part))) {
    throw new MonitorError("invalid_run", "Run directories cannot contain traversal or absolute paths.", 400);
  }
  return parts.join("/");
}

export function validateOpenInput(input: unknown) {
  if (!object(input) || Object.keys(input).some((field) => field !== "run")) {
    throw new MonitorError("invalid_input", "Expected an object containing only an optional run directory.", 400);
  }
  return input.run === undefined ? undefined : relativeId(input.run);
}

async function confined(root: string, filename: string) {
  const [base, target] = await Promise.all([realpath(root), realpath(filename)]);
  const relative = path.relative(base, target);
  if (relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    throw new MonitorError("outside_results", "Artifact resolves outside the selected results directory.", 403);
  }
  return target;
}

function assertManifest(manifest: unknown): asserts manifest is StudyManifest {
  requireValue(object(manifest) && manifest.schema_version === 1
    && manifest.mode === "controlled_study", "Unsupported study manifest format/version.");
  requireValue(manifest.workflow_protocol === "compilation-paired-two-arm-v1"
    && Array.isArray(manifest.conditions) && manifest.conditions.length === ARMS.length
    && manifest.conditions.every((arm, index) => arm === ARMS[index]),
    "Only the two-workflow compilation-only protocol is supported.");
  requireValue(text(manifest.status) && text(manifest.output_directory)
    && text(manifest.created_at_utc) && Number.isFinite(Date.parse(manifest.created_at_utc)), "Missing run status, directory or creation time.");
  requireValue(Array.isArray(manifest.models) && manifest.models.length > 0
    && manifest.models.every(text) && new Set(manifest.models).size === manifest.models.length, "Invalid model list.");
  requireValue(Array.isArray(manifest.schedule) && manifest.schedule.length > 0
    && Array.isArray(manifest.trials), "Invalid schedule or completed trials.");
  requireValue(object(manifest.cloud) && manifest.cloud.enabled === false, "Only static IaC harness studies are supported.");
  requireValue(object(manifest.study) && manifest.study.assessment_mode === "human_review", "Custom-evaluator studies are no longer supported.");
  requireValue(text(manifest.provider), "Missing model provider.");
  const jobs = new Set();
  const models = manifest.models;
  function scheduled(job: unknown): asserts job is ScheduledTrial {
    requireValue(object(job) && text(job.scenario_id) && text(job.model) && models.includes(job.model)
      && count(job.repetition) && job.repetition > 0, "Invalid scheduled trial.");
    requireValue(job.target === undefined || (text(job.target) && ["azure-bicep","azure-terraform","aws-terraform","gcp-terraform"].includes(job.target)),"Unsupported study target.");
    requireValue(job.variant_id === undefined || (text(job.variant_id) && (job.variant_id === "original" || /^random-\d{3,}$/.test(job.variant_id))),"Invalid robustness variant.");
  }
  for (const job of manifest.schedule) {
    scheduled(job);
    requireValue(!jobs.has(key(job)), "Duplicate scheduled trial.");
    jobs.add(key(job));
  }
  const seen = new Set();
  for (const trial of manifest.trials) {
    scheduled(trial);
    requireValue(object(trial) && jobs.has(key(trial)) && !seen.has(key(trial)), "Completed trials do not match the unique schedule.");
    seen.add(key(trial));
    requireValue(object(trial.conditions) && Object.keys(trial.conditions).length === ARMS.length, "Missing or unrecognized condition results.");
    for (const arm of ARMS) {
      const result = trial.conditions[arm];
      requireValue(object(result)
        && ["visible_checks_passed", "generation_failed", "operational_error"]
          .every((field) => typeof result[field] === "boolean")
        && result.accepted === null && object(result.requirement_assessment) && result.requirement_assessment.status === "awaiting_human_review"
        && count(result.attempts) && result.attempts > 0 && number(result.elapsed_seconds)
        && (result.cost_usd === null || number(result.cost_usd))
        && Array.isArray(result.candidates) && result.candidates.length > 0 && result.candidates.every(text),
        `Invalid ${arm} condition result.`);
    }
  }
}

export function validateManifest(manifest: unknown): StudyManifest {
  assertManifest(manifest);
  return manifest;
}

async function candidateFile(run: string, manifest: StudyManifest, candidate: string, filename: string) {
  // Recorded runs can be moved between machines; rebase their original artifact paths.
  const flavor = /^[A-Za-z]:[\\/]/.test(manifest.output_directory)
    || manifest.output_directory.startsWith("\\\\") ? path.win32 : path.posix;
  const relative = flavor.relative(manifest.output_directory, candidate);
  const id = relativeId(relative);
  return confined(run, path.join(run, ...id.split("/"), filename));
}

type OutcomeRow = Workflow & { visiblePassed: boolean; attempts: number; elapsedSeconds: number };

function aggregate(rows: OutcomeRow[]) {
  return {
    evaluated: rows.length,
    accepted: rows.filter((row) => row.accepted).length,
    acceptanceUnknown: rows.filter(row => row.accepted === null).length,
    visiblePassed: rows.filter((row) => row.visiblePassed).length,
    compilationPassed: rows.filter((row) => row.compilation === "passed").length,
    compilationFailed: rows.filter((row) => row.compilation === "failed").length,
    compilationUnknown: rows.filter((row) => !["passed", "failed"].includes(row.compilation)).length,
    generationFailures: rows.filter((row) => row.generationFailed).length,
    operationalErrors: rows.filter((row) => row.operationalError).length,
    meanAttempts: rows.length ? rows.reduce((sum, row) => sum + row.attempts, 0) / rows.length : null,
    meanElapsedSeconds: rows.length ? rows.reduce((sum, row) => sum + row.elapsedSeconds, 0) / rows.length : null,
  };
}

function observedUsage(calls: ModelCall[]) {
  const known = calls.filter((call): call is ModelCall & { usage: NonNullable<ModelCall["usage"]> } => call.usage !== null);
  const inputTokens = known.length ? known.reduce((sum,call) => sum + call.usage.input_tokens,0) : null;
  const outputTokens = known.length ? known.reduce((sum,call) => sum + call.usage.output_tokens,0) : null;
  return {
    requests:calls.length,knownRequests:known.length,unknownRequests:calls.length-known.length,
    inputTokens,outputTokens,totalTokens:inputTokens !== null && outputTokens !== null ? inputTokens+outputTokens : null,
    generationSeconds:calls.length && calls.every((call): call is ModelCall & { generation_seconds: number } => number(call.generation_seconds))
      ? calls.reduce((sum,call) => sum+call.generation_seconds,0) : null,
  };
}

function attributedUsage(conditions: ConditionResult[]) {
  const values = conditions.map(condition => {
    const usage = condition.usage_accounting;
    if (usage !== undefined) {
      requireValue(object(usage) && count(usage.known_requests) && count(usage.unknown_requests)
        && usage.known_requests+usage.unknown_requests === condition.attempts
        && (usage.known_requests ? count(usage.input_tokens) && count(usage.output_tokens)
          : usage.input_tokens === null && usage.output_tokens === null), "Invalid workflow usage accounting.");
      return usage;
    }
    return {
      known_requests:condition.usage ? condition.attempts : 0,
      unknown_requests:condition.usage ? 0 : condition.attempts,
      input_tokens:condition.usage?.input_tokens ?? null,output_tokens:condition.usage?.output_tokens ?? null,
    };
  });
  const knownRequests = values.reduce((sum,value) => sum+value.known_requests,0);
  const inputTokens = knownRequests ? values.reduce((sum,value) => sum+(value.input_tokens ?? 0),0) : null;
  const outputTokens = knownRequests ? values.reduce((sum,value) => sum+(value.output_tokens ?? 0),0) : null;
  return {
    workflows:conditions.length,knownRequests,
    unknownRequests:values.reduce((sum,value) => sum+value.unknown_requests,0),
    inputTokens,outputTokens,totalTokens:inputTokens !== null && outputTokens !== null ? inputTokens+outputTokens : null,
    meanElapsedSeconds:conditions.length ? conditions.reduce((sum,value) => sum+value.elapsed_seconds,0)/conditions.length : null,
  };
}

export async function loadSnapshot(results: string, id: string, target?: string, variant?: string) {
  const runId = relativeId(id);
  const run = await confined(results, path.join(results, ...runId.split("/")));
  const saved = await executionState(run);
  const {manifest,info} = saved;
  const targets = [...new Set(manifest.schedule.map(job => job.target ?? "azure-bicep"))];
  const selectedTarget = target ?? targets[0];
  if (!targets.includes(selectedTarget)) throw new MonitorError("invalid_target","Select a target present in this execution.",400);
  const variants = [...new Set(manifest.schedule.map(job => job.variant_id ?? "original"))].sort();
  const selectedVariant = variant ?? "original";
  if (!variants.includes(selectedVariant)) throw new MonitorError("invalid_variant","Select a prompt variant present in this execution.",400);
  const inScope = (job: ScheduledTrial) => (job.target ?? "azure-bicep") === selectedTarget && (job.variant_id ?? "original") === selectedVariant;
  const scopedTrials = manifest.trials.filter(inScope);
  const scopedSchedule = manifest.schedule.filter(inScope);
  const warnings: string[] = [];
  const status = await observedStatus(manifest,run);
  const operationalRetries = manifest.operational_retries ?? [];
  requireValue(Array.isArray(operationalRetries) && operationalRetries.every(event =>
    object(event) && count(event.trial_index) && event.trial_index > 0 && text(event.status)),
  "Invalid operational retry history.");
  if (operationalRetries.length) warnings.push(
    `${operationalRetries.length} explicitly authorized operational retry attempt(s). Current scenario metrics use replacement results; original failed evidence and its usage remain in the audit and unique execution totals. No quality/policy-based retries are implied.`,
  );
  if (status === "interrupted") warnings.push("The recorded runner process is no longer present. This execution stopped before completion; resume from its checkpoint instead of starting over.");
  if (saved.recoveryUsed) warnings.push("Using a complete recovery checkpoint because Windows blocked the canonical checkpoint replacement. Completed evidence and usage are preserved.");
  if (manifest.resume_history?.length) {
    warnings.push("Resumed execution: incomplete paired trials were archived and restarted. Known abandoned calls remain in usage accounting; uncheckpointed interrupted wall time is unavailable. Review interruption history before pooling results.");
  }
  if (manifest.unknown_interrupted_requests !== undefined && manifest.unknown_interrupted_requests > 0) {
    warnings.push(`${manifest.unknown_interrupted_requests} potentially interrupted requests have unknown invocation/outcome and usage; the saved call ledger cannot account for them.`);
  }
  const validationCache = new Map<string, Promise<ValidationReport | null>>();
  const rows: OutcomeRow[] = [];
  for (const [trialIndex, trial] of manifest.trials.entries()) {
    if (!inScope(trial)) continue;
    for (const arm of ARMS) {
      const condition = trial.conditions[arm];
      const candidate = condition.candidates[condition.candidates.length - 1];
      if (!validationCache.has(candidate)) {
        validationCache.set(candidate, (async () => {
          try {
            const file = await candidateFile(run, manifest, candidate, "validation.json");
            return validationReport(await jsonFile(file));
          } catch (error) {
            warnings.push(`Validation unavailable for a final candidate: ${errorMessage(error)}`);
            return null;
          }
        })());
      }
      const validation = await validationCache.get(candidate);
      rows.push({
        trialIndex, scenario: trial.scenario_id, model: trial.model, repetition: trial.repetition, arm,
        variant: trial.variant_id ?? "original",
        explanation: outcomeSummary(condition),
        accepted: condition.accepted,
        visiblePassed: condition.visible_checks_passed, generationFailed: condition.generation_failed,
        operationalError: condition.operational_error, attempts: condition.attempts,
        elapsedSeconds: condition.elapsed_seconds,
        compilation: (validation?.bicep ?? validation?.terraform)?.status ?? "unknown",
      });
    }
  }
  let calls: ModelCall[] | null = null;
  try {
    const raw = saved.calls ?? await jsonFile(await confined(run, path.join(run, "calls.json")));
    requireValue(Array.isArray(raw) && raw.every((call: unknown) => object(call)
      && text(call.model) && text(call.status)
      && (call.usage === null || (object(call.usage) && count(call.usage.input_tokens) && count(call.usage.output_tokens)))),
    "Invalid call ledger.");
    calls = raw as ModelCall[];
  } catch (error) {
    calls = null;
    warnings.push(`Call ledger unavailable: ${errorMessage(error)}`);
  }
  const knownUsage = calls?.filter((call): call is ModelCall & { usage: NonNullable<ModelCall["usage"]> } => call.usage !== null) ?? [];
  const scenarioIds = [...new Set(scopedSchedule.map((job) => job.scenario_id))].sort();
  const active = status === "started";
  const completedJobs = new Set(manifest.trials.map(key));
  const retryIndex = active ? operationalRetries.findLast(event => event.status === "running")?.trial_index : null;
  const retryJob = retryIndex ? manifest.schedule[retryIndex - 1] : null;
  const nextJob = active ? retryJob ?? scopedSchedule.find((job) => !completedJobs.has(key(job))) : null;
  let summaryAvailable = false;
  try {
    await confined(run, path.join(run, "summary.json"));
    summaryAvailable = true;
  } catch (error) {
    if (errorCode(error) !== "ENOENT") warnings.push(`Summary unavailable: ${errorMessage(error)}`);
  }
  return {
    run: runId, status, recordedStatus:manifest.status, provider: manifest.provider,
    operationalRetries,
    target:selectedTarget,targets,executionCompleted:manifest.trials.length,executionTotal:manifest.schedule.length,
    variant:selectedVariant,variants,
    securityCheckIds:manifest.target_security_checks?.[selectedTarget] ?? [],
    checkovEnabled:typeof manifest.validation?.run_checkov === "boolean" ? manifest.validation.run_checkov : null,
    cloudEnabled: manifest.cloud.enabled,
    assessmentMode:manifest.study.assessment_mode,
    createdAt: manifest.created_at_utc, completedAt: manifest.completed_at_utc ?? null,
    updatedAt: info.mtime.toISOString(), observedAt: new Date().toISOString(),
    completed: scopedTrials.length, total: scopedSchedule.length,
    generationRequests: calls?.length ?? null,
    maximumGenerationRequests: manifest.maximum_generation_requests ?? manifest.maximum_physical_model_calls ?? null,
    summaryAvailable, activeJob: nextJob ? {
      scenario: nextJob.scenario_id, model: nextJob.model, repetition: nextJob.repetition,
      variant: nextJob.variant_id ?? "original",
      retryTrialIndex:retryIndex ?? null,
    } : null,
    usage: {
      byModel:manifest.models.map(model => ({model,...(calls ? observedUsage(calls.filter(call => call.model === model))
        : {requests:null,knownRequests:null,unknownRequests:null,inputTokens:null,outputTokens:null,totalTokens:null,generationSeconds:null})})),
      byModelCondition:manifest.models.flatMap(model => ARMS.map(arm => ({
        model,arm,...attributedUsage(manifest.trials.filter(trial => trial.model === model).map(trial => trial.conditions[arm])),
      }))),
      knownRequests: knownUsage.length,
      unknownRequests: calls ? calls.length - knownUsage.length : null,
      inputTokens: knownUsage.length ? knownUsage.reduce((sum, call) => sum + call.usage.input_tokens, 0) : null,
      outputTokens: knownUsage.length ? knownUsage.reduce((sum, call) => sum + call.usage.output_tokens, 0) : null,
      costUsd: calls?.length && calls.every((call): call is ModelCall & { cost_usd: number } => number(call.cost_usd))
        ? calls.reduce((sum, call) => sum + call.cost_usd, 0) : null,
    },
    conditions: Object.fromEntries(ARMS.map((arm) => [arm, aggregate(rows.filter((row) => row.arm === arm))])),
    models: manifest.models.map((model) => ({
      model,
      completed: scopedTrials.filter((trial) => trial.model === model).length,
      total: scopedSchedule.filter((job) => job.model === model).length,
      conditions: Object.fromEntries(ARMS.map((arm) => [arm, aggregate(rows.filter((row) => row.model === model && row.arm === arm))])),
    })),
    scenarios: scenarioIds.map((scenario) => ({
      scenario, completed: scopedTrials.filter((trial) => trial.scenario_id === scenario).length,
      total: scopedSchedule.filter((job) => job.scenario_id === scenario).length,
      feedback: aggregate(rows.filter((row) => row.scenario === scenario && row.arm === "tool_feedback")),
      models: manifest.models.map((model) => ({
        model,
        completed: scopedTrials.filter(trial => trial.scenario_id === scenario && trial.model === model).length,
        total: scopedSchedule.filter(job => job.scenario_id === scenario && job.model === model).length,
        conditions: Object.fromEntries(ARMS.map(arm => [arm, aggregate(rows.filter(row =>
          row.scenario === scenario && row.model === model && row.arm === arm))])),
      })),
    })),
    warnings: [...new Set(warnings)], trials: rows,
  };
}

export async function listRuns(results: string) {
  let groups;
  try {
    groups = await readdir(results, { withFileTypes: true });
  } catch (error) {
    if (errorCode(error) === "ENOENT") return [];
    throw error;
  }
  const runs: (SavedRun & { updatedAt: string | null })[] = [];
  async function addRun(id: string, directory: string) {
    try {
      const {manifest,info} = await executionState(directory);
      runs.push({ run: id, status: await observedStatus(manifest,directory), completed: manifest.trials.length,
        total: manifest.schedule.length, updatedAt: info.mtime.toISOString() });
    } catch (error) {
      runs.push({ run: id, status: "unreadable", error: errorMessage(error), updatedAt: null });
    }
  }
  for (const group of groups.filter((entry) => entry.isDirectory())) {
    const groupPath = await confined(results, path.join(results, group.name));
    if (group.name.startsWith("study-")) {
      await addRun(group.name, groupPath);
      continue;
    }
    for (const folder of await readdir(groupPath, { withFileTypes: true })) {
      if (!folder.isDirectory() || !folder.name.startsWith("study-")) continue;
      const id = `${group.name}/${folder.name}`;
      await addRun(id, path.join(groupPath, folder.name));
    }
  }
  return runs.sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

export function outcomeSummary(condition: ConditionResult) {
  if (condition.generation_failed) return "Generation failed; there is no complete final candidate.";
  if (condition.operational_error) return "An execution or compiler/provider validation operation failed. This is an operational failure.";
  return `${condition.visible_checks_passed ? "Compiler/provider validation passed." : "Compiler/provider validation did not pass."} Requirement satisfaction has not been assessed; deployment and runtime behavior are unverified.`;
}

async function detailSource(results: string, parameters: URLSearchParams) {
  const allowed = new Set(["run", "trial", "arm", "file"]);
  if ([...parameters.keys()].some(key => !allowed.has(key) || parameters.getAll(key).length !== 1)) {
    throw new MonitorError("invalid_detail", "Unrecognized or repeated detail parameters.", 400);
  }
  const runId = relativeId(parameters.get("run"));
  const index = parameters.get("trial");
  const arm = parameters.get("arm");
  if (!/^(0|[1-9]\d*)$/.test(index ?? "") || !Number.isSafeInteger(Number(index)) || !isArm(arm)) {
    throw new MonitorError("invalid_detail", "Choose a saved trial index and condition.", 400);
  }
  const directory = await confined(results, path.join(results, ...runId.split("/")));
  const {manifest} = await executionState(directory);
  const trial = manifest.trials[Number(index)];
  if (!trial) throw new MonitorError("missing_trial", "This paired trial has not been saved.", 404);
  const condition = trial.conditions[arm];
  return {runId, directory, manifest, trial, arm, condition, candidate:condition.candidates[condition.candidates.length - 1]};
}

function isArm(value: unknown): value is Arm {
  return value === "one_shot" || value === "tool_feedback";
}

function validationReport(data: unknown): ValidationReport {
  const compilation = object(data) ? data.bicep ?? data.terraform : undefined;
  requireValue(object(data) && object(compilation) && text(compilation.status), "Invalid validation report.");
  return data as ValidationReport;
}

export async function loadDetail(results: string, parameters: URLSearchParams) {
  const source = await detailSource(results, parameters);
  const {manifest, trial, condition, arm, directory, candidate} = source;
  const warnings: string[] = [];
  async function artifact(name: string) {
    try { return validationReport(await jsonFile(await candidateFile(directory, manifest, candidate, name))); }
    catch (error) { warnings.push(`${name}: ${errorMessage(error)}`); return null; }
  }
  const validation = await artifact("validation.json");
  const terraform = trial.target?.endsWith("-terraform") === true;
  const compilation = terraform ? validation?.terraform : validation?.bicep;
  const limit = arm === "one_shot" ? 1 : manifest.study?.max_iterations;
  const stopped = arm === "one_shot" ? "One-shot always uses one generation and does not refine."
    : condition.generation_failed ? "Generation failed, so refinement stopped."
    : condition.visible_checks_passed ? "Refinement stopped when the enabled visible validators passed."
    : condition.attempts >= limit ? "The attempt budget was reached without a visible-validator pass."
    : "Inspect the recorded generation and validator evidence for the stopping cause.";
  const policyFailures = [];
  if (compilation?.status !== "passed") {
    if (compilation?.stderr) policyFailures.push(compilation.stderr);
    if (compilation?.error) policyFailures.push(compilation.error);
    if (compilation?.diagnostics?.length) policyFailures.push(JSON.stringify(compilation.diagnostics,null,2));
  }
  const gates = [
    {name:"Generation",status:condition.generation_failed ? "failed" : "passed",description:"Requires a complete model response."},
    {name:terraform ? "Terraform validation" : "Bicep compilation",status:compilation?.status ?? "unknown",description:terraform ? "terraform validate against pinned provider schemas; no plan/apply or runtime test." : "Syntax/type compilation to ARM; not a deployment test."},
    {name:"Human requirement review",status:"not_assessed",description:"No scenario-specific evaluator is used. Compiler success does not establish requirement satisfaction."},
  ];
  return {
    run:source.runId, scenario:trial.scenario_id, model:trial.model, repetition:trial.repetition, arm,
    variant:trial.variant_id ?? "original",
    accepted:condition.accepted, summary:outcomeSummary(condition),
    attempts:condition.attempts, attemptLimit:limit, gates, checks:[],
    artifacts:[...(terraform ? [["terraform","Terraform HCL"],["providers","Pinned provider configuration"],["lock","Provider lock"],["arm","Parsed Terraform configuration"]] : [["bicep","Bicep candidate"],["arm","Compiled ARM"]]),["validation","Validator report"],["generation","Generation metadata"]],
    stopping:`${stopped} Requirement satisfaction is unassessed and does not control stopping.`,
    warnings,
    policyFailures,
    sharedInitial:"Both conditions in this paired trial share the initial candidate; repeated appearances are not independent generations.",
  };
}

interface MonitorOptions {
  run?: string;
  controller?: ReturnType<typeof createController> | null;
  onError?: (error: unknown) => void | Promise<void>;
}

export async function createMonitor(workspace: string, { run, controller = null, onError = () => {} }: MonitorOptions = {}) {
  const results = path.join(workspace, "results");
  const routes: [string, string, string][] = [
    ["/", "index.html", "text/html; charset=utf-8"],
    ["/app.js", "assets/app.js", "text/javascript; charset=utf-8"],
    ["/THIRD_PARTY_LICENSES.txt", "assets/THIRD_PARTY_LICENSES.txt", "text/plain; charset=utf-8"],
    ["/styles.css", "styles.css", "text/css; charset=utf-8"],
  ];
  const assets = new Map(await Promise.all(routes.map(async ([route, filename, type]) =>
    [route, { type, body: await readFile(new URL(`./public/${filename}`, import.meta.url)) }] as const)));
  let selected = run === undefined ? (await listRuns(results))[0]?.run : relativeId(run);
  let selectedTarget: string | undefined;
  let selectedVariant: string | undefined;
  if (selected) await loadSnapshot(results, selected);
  let closePromise: Promise<void> | undefined;
  const monitor = {
    get selected() { return selected ?? null; },
    url: "",
    listRuns: () => listRuns(results),
    snapshot: async (target?: string, variant?: string) => {
      selected ??= (await listRuns(results))[0]?.run;
      if (selected) {
        const result = await loadSnapshot(results,selected,target ?? selectedTarget,variant ?? selectedVariant);
        selectedTarget = result.target;
        selectedVariant = result.variant;
        return result;
      }
      return {
        run: null, status: "empty", message: "No saved controlled-study executions found under results.",
      };
    },
    async select(input: unknown) {
      const candidate = validateOpenInput(input);
      if (candidate === undefined) throw new MonitorError("invalid_input", "A run directory is required.", 400);
      await loadSnapshot(results, candidate);
      selected = candidate;
      selectedTarget = undefined;
      selectedVariant = undefined;
    },
    close: (): Promise<void> => closePromise ??= new Promise<void>((resolve, reject) => {
      controller?.close();
      server.close((error) => error ? reject(error) : resolve());
      server.closeIdleConnections();
    }),
  };
  const server = createServer(async (request, response) => {
    const send = (status: number, body: unknown, type = "application/json; charset=utf-8", headers: OutgoingHttpHeaders = {}) => {
      response.writeHead(status, {
        "Content-Type": type, "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'",
        ...headers,
      });
      response.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    try {
      if (request.headers.host !== new URL(monitor.url).host) {
        throw new MonitorError("invalid_host", "Unexpected request host.", 403);
      }
      const url = new URL(request.url ?? "/", monitor.url);
      const asset = assets.get(url.pathname);
      if (request.method === "GET" && asset) {
        send(200, asset.body, asset.type);
      } else if (request.method === "GET" && url.pathname === "/favicon.ico") {
        send(204, "", "image/x-icon");
      } else if (request.method === "GET" && url.pathname === "/api/runs") {
        send(200, await monitor.listRuns());
      } else if (request.method === "GET" && url.pathname === "/api/state") {
        if ([...url.searchParams.keys()].some(key => !["target","variant"].includes(key)) || ["target","variant"].some(key => url.searchParams.getAll(key).length > 1)) throw new MonitorError("invalid_target","Only one target and one variant query parameter are permitted.",400);
        send(200, await monitor.snapshot(url.searchParams.get("target") ?? undefined,url.searchParams.get("variant") ?? undefined));
      } else if (request.method === "GET" && url.pathname === "/api/control") {
        send(200, controller ? await controller.state() : { enabled: false });
      } else if (request.method === "GET" && url.pathname === "/api/detail") {
        send(200, await loadDetail(results, url.searchParams));
      } else if (request.method === "GET" && url.pathname === "/api/detail/artifact") {
        const source = await detailSource(results, url.searchParams);
        const files: Record<string, string> = {validation:"validation.json",generation:"generation.json",bicep:"template.bicep",terraform:"main.tf",providers:"providers.tf",lock:".terraform.lock.hcl",arm:"template.json"};
        const name = url.searchParams.get("file") ?? "";
        const filename = files[name];
        if (!filename || !Object.hasOwn(files, name)) throw new MonitorError("invalid_artifact", "Choose a permitted candidate artifact.", 400);
        const file = await candidateFile(source.directory, source.manifest, source.candidate, filename);
        send(200, await readFile(file), filename.endsWith(".json") ? "application/json" : "text/plain", {"Content-Disposition":`attachment; filename="${filename}"`});
      } else if (request.method === "POST" && ["/api/select", "/api/settings", "/api/models", "/api/plan", "/api/start", "/api/shutdown"].includes(url.pathname)) {
        if (request.headers.origin !== monitor.url || request.headers["content-type"]?.split(";")[0] !== "application/json") {
          throw new MonitorError("invalid_origin", "Selection requires same-origin JSON.", 403);
        }
        const limit = url.pathname === "/api/select" ? 2048 : 16384;
        let size = 0;
        const chunks: Buffer[] = [];
        for await (const chunk of request) {
          size += chunk.length;
          if (size <= limit) chunks.push(chunk);
        }
        if (size > limit) throw new MonitorError("input_too_large", `Input exceeds ${limit} bytes.`, 413);
        let input: unknown;
        try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
        catch { throw new MonitorError("invalid_input", "Selection must be valid JSON.", 400); }
        if (url.pathname === "/api/select") {
          await monitor.select(input);
          send(200, { run: selected });
        } else {
          if (!controller) throw new MonitorError("read_only", "Launch with --ui to enable execution controls.", 403);
          if (url.pathname === "/api/shutdown") {
            if (!object(input) || Object.keys(input).length) throw new MonitorError("invalid_input", "Shutdown expects an empty object.", 400);
            send(200, {status:"closing"});
            setImmediate(() => monitor.close().catch(onError));
          } else {
            const operation = url.pathname.slice(5);
            if (operation !== "settings" && operation !== "models" && operation !== "plan" && operation !== "start") {
              throw new MonitorError("not_found", "Unknown control endpoint.", 404);
            }
            send(200, await controller[operation](input));
          }
        }
      } else if (request.method === "GET" && /^\/api\/download\/(manifest|calls|summary)$/.test(url.pathname)) {
        if (!selected) throw new MonitorError("no_run", "Select an execution first.", 404);
        const name = `${url.pathname.split("/").at(-1)}.json`;
        const directory = await confined(results, path.join(results, ...selected.split("/")));
        const saved = await executionState(directory);
        const data = name === "manifest.json" ? saved.manifest
          : name === "calls.json" && saved.calls ? saved.calls
          : name === "summary.json" && object(saved.manifest.summary) ? saved.manifest.summary
          : await jsonFile(await confined(directory, path.join(directory, name)));
        send(200, data, "application/json; charset=utf-8", { "Content-Disposition": `attachment; filename="${name}"` });
      } else {
        throw new MonitorError("not_found", "Unknown monitor endpoint.", 404);
      }
    } catch (error) {
      send(error instanceof MonitorError ? error.status : errorCode(error) === "ENOENT" ? 404 : 500, {
        error: errorCode(error) ?? "monitor_error",
        message: error instanceof MonitorError ? error.message : `Cannot read execution artifacts (${errorCode(error) ?? "unexpected error"}).`,
      });
      await onError(error);
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 15000;
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  monitor.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return monitor;
}
