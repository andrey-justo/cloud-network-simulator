import { useEffect, useRef, useState } from "react";
import { errorMessage, post } from "./api";
import type { Control, EnabledControl, ModelOptions, Operation, Preview, RunParameters, Settings } from "./types";
import { Table } from "./ui";

type Fields = { models: string; targets: string; scenarios: string; repetitions: string; max_iterations: string; random_seed: string; max_tokens: string; robustness_variants: string };
const emptyFields: Fields = { models: "", targets: "", scenarios: "", repetitions: "1", max_iterations: "5", random_seed: "1729", max_tokens: "12000", robustness_variants: "0" };
function fieldsFrom(settings: Settings): Fields {
  return {
    models: settings.models.join(", "), targets: settings.targets.join(", "), scenarios: settings.scenarios.join(", "),
    repetitions: String(settings.repetitions), max_iterations: String(settings.max_iterations),
    random_seed: String(settings.random_seed), max_tokens: String(settings.max_tokens),
    robustness_variants: String(settings.robustness_variants ?? 0),
  };
}
const inputs: { key: keyof Fields; id: string; label: string; numeric?: boolean; min?: number }[] = [
  { key: "models", id: "run-models", label: "Models (comma-separated)" },
  { key: "targets", id: "run-targets", label: "Cloud / IaC targets (comma-separated)" },
  { key: "scenarios", id: "run-scenarios", label: "Scenarios (comma-separated)" },
  { key: "repetitions", id: "run-repetitions", label: "Repetitions", numeric: true, min: 1 },
  { key: "max_iterations", id: "run-iterations", label: "Attempt budget per arm", numeric: true, min: 1 },
  { key: "random_seed", id: "run-seed", label: "Schedule / robustness seed", numeric: true },
  { key: "robustness_variants", id: "run-robustness", label: "Randomized variants per scenario (0 disables; prepare bundles first)", numeric: true, min: 0 },
  { key: "max_tokens", id: "run-tokens", label: "Maximum output tokens", numeric: true, min: 1 },
];
function RunnerForm({ control, selectedRun, refresh }: { control: EnabledControl; selectedRun: string | null; refresh: () => Promise<void> }) {
  const [operation, setOperation] = useState<Operation>(control.parameters?.operation ?? "new");
  const [config, setConfig] = useState(control.defaultConfig ?? control.configs[0]?.config ?? "");
  const [fields, setFields] = useState(emptyFields);
  const [login, setLogin] = useState(control.parameters?.login ?? false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [discovering, setDiscovering] = useState(false);
  const discovery = useRef<AbortController | null>(null);
  const revision = useRef(0);
  const initial = useRef(true);
  const source = selectedRun ?? control.parameters?.source_run;
  const configs = useRef(control.configs);
  configs.current = control.configs;
  const initialParameters = useRef(control.parameters);
  function invalidate() {
    revision.current++;
    setPreview(null);
    setConfirmed(false);
  }
  useEffect(() => {
    const request = new AbortController();
    invalidate();
    setError("");
    setAvailableModels([]);
    discovery.current?.abort();
    setDiscovering(false);
    async function load() {
      setLoadingSettings(true);
      try {
        let settings: Settings;
        if (operation === "new") {
          const configuration = configs.current.find(item => item.config === config);
          if (!configuration) throw new Error("Select an available configuration.");
          settings = configuration;
        } else {
          if (!source) throw new Error("Select an execution in Monitor first.");
          settings = await post<Settings>("/api/settings", { source_run: source }, request.signal);
        }
        if (request.signal.aborted) return;
        const nextFields = fieldsFrom(settings);
        if (initial.current && initialParameters.current?.scenarios) nextFields.scenarios = initialParameters.current.scenarios.join(", ");
        if (initial.current && initialParameters.current?.models) nextFields.models = initialParameters.current.models.join(", ");
        initial.current = false;
        setFields(nextFields);
      } catch (failure) {
        if (!request.signal.aborted) setError(errorMessage(failure));
      } finally {
        if (!request.signal.aborted) setLoadingSettings(false);
      }
    }
    void load();
    return () => { request.abort(); discovery.current?.abort(); discovery.current = null; };
  }, [operation, config, operation === "new" ? null : source]);
  function parameters(): RunParameters {
    const result: RunParameters = { operation, login, ...(operation === "new" ? { config } : { source_run: source }) };
    const split = (value: string) => value.split(",").map(item => item.trim()).filter(Boolean);
    if (operation !== "resume") Object.assign(result, {
      models: split(fields.models), targets: split(fields.targets), scenarios: split(fields.scenarios),
      repetitions: Number(fields.repetitions), max_iterations: Number(fields.max_iterations),
      random_seed: Number(fields.random_seed), max_tokens: Number(fields.max_tokens),
      robustness_variants: Number(fields.robustness_variants),
    });
    return result;
  }
  const blocked = !!preview?.execution_blockers?.length;
  const canStart = !!preview && !blocked && confirmed && !busy && !loadingSettings && !discovering && control.job?.status !== "running";
  async function discoverModels() {
    const request = new AbortController();
    discovery.current = request;
    const currentRevision = revision.current;
    setDiscovering(true);
    setAvailableModels([]);
    setError("");
    try {
      const result = await post<ModelOptions>("/api/models", {
        operation, login, ...(operation === "new" ? { config } : { source_run: source }),
      }, request.signal);
      if (!request.signal.aborted && revision.current === currentRevision) setAvailableModels(result.models);
    } catch (failure) {
      if (!request.signal.aborted && revision.current === currentRevision) setError(errorMessage(failure));
    } finally {
      if (discovery.current === request) setDiscovering(false);
    }
  }
  async function prepare() {
    invalidate();
    const currentRevision = revision.current;
    setBusy(true);
    setError("");
    try {
      const result = await post<Preview>("/api/plan", parameters());
      if (revision.current === currentRevision) setPreview(result);
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  async function start() {
    if (!canStart || !preview) return;
    setBusy(true);
    setError("");
    try {
      await post("/api/start", { plan_id: preview.plan_id, confirmed });
      invalidate();
      await refresh();
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <>
    <form id="run-form" onSubmit={event => { event.preventDefault(); void prepare(); }}>
      <fieldset className="runner-fields" disabled={busy || loadingSettings}>
        <div className="parameter-grid">
          <label htmlFor="run-config">Configuration<select id="run-config" value={config} disabled={operation !== "new"}
            onChange={event => { invalidate(); setConfig(event.target.value); }}>
            {control.configs.map(item => <option key={item.config} value={item.config}>{item.config}</option>)}</select></label>
          <label htmlFor="run-operation">Operation<select id="run-operation" value={operation} onChange={event => {
            const value = event.target.value;
            if (value === "new" || value === "resume" || value === "full-rerun") { invalidate(); setOperation(value); }
          }}><option value="new">New experiment</option><option value="resume">Resume selected execution</option><option value="full-rerun">Full rerun of selected execution</option></select></label>
          {inputs.map(input => <label key={input.key} htmlFor={input.id}>{input.label}<input id={input.id} required disabled={operation === "resume"}
            type={input.numeric ? "number" : "text"} min={input.min} value={fields[input.key]}
            onChange={event => { invalidate(); setFields({ ...fields, [input.key]: event.target.value }); }} /></label>)}
        </div>
        <button type="button" disabled={operation === "resume" || discovering} onClick={() => { void discoverModels(); }}>
          {discovering ? "Discovering Copilot models..." : "Discover Copilot models (no generation)"}
        </button>
        <p className="micro">Discovery uses your authenticated Copilot account and sends no generation request. Select one or more models below, or retain manually entered IDs. Resume keeps its frozen model list.</p>
        {availableModels.length > 0 && <div>
          <label htmlFor="run-available-models">Available Copilot models</label>
          <select id="run-available-models" multiple size={Math.min(8, availableModels.length)}
            value={fields.models.split(",").map(value => value.trim()).filter(Boolean)}
            disabled={operation === "resume"}
            onChange={event => {
              invalidate();
              setFields({ ...fields, models: Array.from(event.currentTarget.selectedOptions, option => option.value).join(", ") });
            }}>
            {availableModels.map(model => <option key={model} value={model}>{model}</option>)}
          </select>
          <p className="micro">Use Ctrl/Cmd or Shift to select multiple models. Discovery never substitutes a configured model.</p>
          {fields.models.split(",").map(value => value.trim()).filter(value => value && !availableModels.includes(value)).length > 0 &&
            <p role="status">Some configured IDs are not in the discovered list. Edit or select models; unavailable IDs will block execution.</p>}
        </div>}
        <p id="run-source" className="micro">{operation === "new" ? "Output: results/ui-runs (new directory for each execution)." : `Source: ${source ?? "Select an execution in Monitor first."}`}</p>
        <p className="micro">Resume keeps the frozen parameters and completed paired trials. Incomplete trajectories are archived and retried from their shared initial candidate, not continued mid-conversation. Legacy executions without managed checkpoints require a full rerun.</p>
        <label className="toggle"><input id="run-login" type="checkbox" checked={login} onChange={event => { invalidate(); setLogin(event.target.checked); }} /> Allow browser sign-in if cached Copilot authentication is unavailable</label>
        <button id="preview-run" type="submit" disabled={discovering}>Preview plan (no model calls)</button>
      </fieldset>
      {preview && <div id="run-preview" className="notice">
        {preview.completed} completed / {preview.total} planned paired trials. At most {preview.maximum_new_generation_requests} new generation requests; {preview.workflows} remaining workflows. Targets: {preview.targets.join(", ")}. {preview.note}
        {preview.scenario_count !== undefined && preview.implementation_count !== undefined &&
          <p>{preview.scenario_count} scenario definitions reused across {preview.implementation_count} supported scenario/target pairs. Models and repetitions are separate execution dimensions.</p>}
        {preview.scenario_target_matrix && <details className="implementation-matrix"><summary>Scenario / cloud / IaC method matrix</summary>
          <Table caption="Scenario implementations by cloud and IaC method" headings={["Scenario", "Cloud", "IaC method", "Target binding"]}>
            {preview.scenario_target_matrix.map(item => <tr key={`${item.scenario_id}/${item.target}`}><td>{item.scenario_id}</td>
              <td>{item.cloud}</td><td>{item.method}</td><td>{item.target}</td></tr>)}
          </Table>
        </details>}
        {!!preview.skipped_variants.length && <p>Unsupported combinations excluded: {preview.skipped_variants.map(item => `${item.intent} / ${item.target}: ${item.reason}`).join("; ")}</p>}
        {blocked && <p>Execution blocked: {preview.execution_blockers.join(" ")}</p>}
      </div>}
      <label className="toggle"><input id="confirm-paid" type="checkbox" checked={confirmed} disabled={!preview || blocked || busy}
        onChange={event => setConfirmed(event.target.checked)} /> I authorize the previewed model calls and any additional interrupted-trial retries.</label>
      <button id="start-run" type="button" disabled={!canStart} onClick={() => void start()}>Start previewed execution</button>
    </form>
    {error && <div id="run-error" className="notice error" role="alert">{error}</div>}
  </>;
}
export function Runner({ control, selectedRun, refresh }: { control: Control | null; selectedRun: string | null; refresh: () => Promise<void> }) {
  const job = control?.enabled ? control.job : null;
  return <section id="runner" className="panel" aria-label="Static experiment runner">
    <p className="eyebrow">STATIC EXPERIMENTS ONLY</p><h2>Run, resume or rerun</h2>
    <p>Model calls consume your provider allowance. Cloud deployment is never enabled here.</p>
    <p className="micro">Keep this dashboard open during execution. Closing its canvas or stopping its CLI server interrupts the managed worker; saved paired trials remain resumable.</p>
    {!control ? <p role="status">Loading execution controls...</p> : !control.enabled
      ? <div id="runner-unavailable" className="notice">Execution controls are unavailable. Start the project with <code>python main.py --ui</code>.</div>
      : <>{!!control.warnings?.length && <div id="runner-warnings" className="notice">{control.warnings.join("; ")}</div>}
        <RunnerForm control={control} selectedRun={selectedRun} refresh={refresh} /></>}
    <p id="job-status" role="status" aria-live="polite">{job
      ? `Execution ${job.status}${job.run ? ` / ${job.run}` : ""}${job.message ? `: ${job.message}` : ""}`
      : "No execution started by this dashboard."}</p>
  </section>;
}
