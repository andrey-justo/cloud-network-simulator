import { useEffect, useState } from "react";
import { ARMS } from "./types";
import type { DetailSelection, Snapshot } from "./types";
import { CONDITION_LABELS as labels } from "./comparison";
import { BestCondition, ScenarioComparison, useComparison } from "./ComparisonPanel";
import { WorkflowDetail } from "./WorkflowDetail";
import { Badge, duration, Fold, format, percent, Table } from "./ui";
import type { Folds } from "./ui";

export const MONITOR_FOLDS = ["execution-selection", "run-metrics", "outcomes", "scenario-comparison-panel",
  "scenarios", "usage", "token-breakdown", "workflows", "warnings", "workflow-detail", "saved-evidence", "best-condition"];
export function Dashboard({ snapshot: data, folds }: { snapshot: Snapshot; folds: Folds }) {
  const [model, setModel] = useState("");
  const [scenario, setScenario] = useState("");
  const [outcome, setOutcome] = useState("");
  const [detail, setDetail] = useState<DetailSelection | null>(null);
  const comparison = useComparison(data);
  useEffect(() => { setDetail(null); }, [data.run, data.target, data.variant]);
  const selectedModel = data.models.find(entry => entry.model === model);
  const selectedScenario = data.scenarios.some(entry => entry.scenario === scenario) ? scenario : "";
  const conditions = selectedModel?.conditions ?? data.conditions;
  const active = data.status === "started";
  const age = (Date.now() - Date.parse(data.updatedAt)) / 1000;
  const warnings = [...data.warnings, ...(active && age > 600
    ? [`No completed-trial update in ${duration(age)}. A long trial or an interrupted runner may cause this; process liveness is not inferred.`] : [])];
  const rows = data.trials.filter(row => (!selectedModel || row.model === selectedModel.model)
    && (!selectedScenario || row.scenario === selectedScenario)
    && (!outcome || (outcome === "passed" ? row.compilation === "passed" : outcome === "unassessed"
      ? row.accepted === null : row.compilation !== "passed" || row.operationalError || row.generationFailed)));
  const feedback = conditions.tool_feedback;
  const baseline = conditions.one_shot;
  return <div id="dashboard">
    <div className="scope"><span id="scope-label">{data.cloudEnabled ? "CLOUD-ENABLED STUDY" : "STATIC ONLY"} / {data.target} / {data.variant ?? "original"}</span>
      <span>Static acceptance is not proof of deployment or network behavior.</span></div>
    <p id="target-profile" className="micro">IaC Harness Orchestrator: native compiler/provider validation only. No custom scenario evaluator or automated quality verdict. Requirement satisfaction awaits human review. Usage breakdowns cover the whole execution.</p>
    <Fold id="run-metrics" title="Run progress" className="metrics" folds={folds}>
      <article className="metric"><p className="eyebrow">PAIRED TRIALS</p><p id="trial-count" className="metric-value">{data.completed} / {data.total}</p>
        <progress id="run-progress" max={data.total} value={data.completed} aria-label="Completed paired trials" />
        <p className="micro">{percent(data.completed, data.total)} for selected target and prompt variant / {data.completed * ARMS.length} workflows. Whole execution: {data.executionCompleted}/{data.executionTotal} paired trials.</p></article>
      <article className="metric"><p className="eyebrow">GENERATION REQUESTS</p><p id="request-count" className="metric-value">{format(data.generationRequests)}</p>
        <p className="micro">Whole execution: maximum {format(data.maximumGenerationRequests)} generation requests; backend calls may differ. Token accounting and wall time also cover all targets.</p>
        <p className="micro">Saved ledger; shared initial counted once.</p></article>
      <article className="metric"><p className="eyebrow">ELAPSED WALL TIME</p><p id="elapsed" className="metric-value">{duration(((data.completedAt ? Date.parse(data.completedAt) : Date.now()) - Date.parse(data.createdAt)) / 1000)}</p>
        <p className="micro">Since run creation; includes idle time.</p><p className="micro">{data.activeJob
          ? `${data.activeJob.retryTrialIndex ? `Retrying operationally failed trial ${data.activeJob.retryTrialIndex}` : "Next unfinished"}: ${data.activeJob.scenario}, ${data.activeJob.model}, rep ${data.activeJob.repetition}.`
          : "No unfinished scheduled trial recorded."}</p></article>
      <article className="metric"><p className="eyebrow">OPERATIONAL ERRORS</p><p id="error-count" className="metric-value">{format(ARMS.reduce((sum, arm) => sum + data.conditions[arm].operationalErrors, 0))}</p>
        <p className="micro">Completed condition workflows.</p><p className="micro">{ARMS.reduce((sum, arm) => sum + data.conditions[arm].generationFailures, 0)} workflows with generation failure</p></article>
    </Fold>
    <Fold id="outcomes" title="Static outcomes" folds={folds}>
      <div className="section-heading"><p className="eyebrow">CONTROLLED COMPARISON</p>
        <label htmlFor="model-filter">Model<select id="model-filter" value={selectedModel?.model ?? ""} onChange={event => setModel(event.target.value)}>
          <option value="">All models</option>{data.models.map(entry => <option key={entry.model}>{entry.model}</option>)}</select></label></div>
      <p className="micro">Compiler/provider validation only. Requirement satisfaction remains unassessed; no scenario-specific evaluator is used.</p>
      <Table caption="Condition outcomes for the selected model" bodyId="condition-rows" headings={["Condition", "Compilable", "Mean attempts", "Mean elapsed"]}>
        {ARMS.map(arm => {
          const value = conditions[arm];
          return <tr key={arm}><td className="arm-name">{labels[arm]}</td>
            <td>{value.compilationPassed} / {value.evaluated}{value.compilationUnknown ? ` (${value.compilationUnknown} unknown)` : ""}</td>
            <td>{value.meanAttempts?.toFixed(2) ?? "Unknown"}</td><td>{duration(value.meanElapsedSeconds)}</td></tr>;
        })}
      </Table>
      <p className="comparison">{feedback.evaluated && !feedback.compilationUnknown && !baseline.compilationUnknown
        ? `Diagnostic-guided refinement minus one-shot: ${((feedback.compilationPassed - baseline.compilationPassed) / feedback.evaluated * 100).toFixed(1)} percentage points in completed paired trials. Descriptive, not a significance claim.`
        : "No complete compiler/provider evidence to compare yet. Requirement satisfaction remains unassessed."}</p>
    </Fold>
    <Fold id="scenario-comparison-panel" title="Selected models / scenario / condition" folds={folds}><ScenarioComparison snapshot={data} state={comparison} /></Fold>
    <div className="two-column">
      <Fold id="scenarios" title="Scenarios" folds={folds}><p className="eyebrow">BENCHMARK COVERAGE</p><span className="micro">Completed / planned paired trials</span>
        <div id="scenario-grid" className="scenario-grid">{data.scenarios.map(value => <article key={value.scenario} className="scenario">
          <strong>{value.scenario}</strong><progress max={value.total} value={value.completed} aria-label={`${value.scenario}: ${value.completed} of ${value.total} paired trials completed`} />
          <p className="micro">{value.completed} / {value.total}</p><p className="micro">{value.feedback.acceptanceUnknown ? "Requirement review pending" : `Feedback accepted ${value.feedback.accepted}/${value.feedback.evaluated}`}</p></article>)}</div>
      </Fold>
      <Fold id="usage" title="Tokens & accounting" folds={folds}><p className="eyebrow">OBSERVED USAGE</p><dl className="usage">
        <div><dt>Input tokens</dt><dd id="input-tokens">{format(data.usage.inputTokens)}</dd></div>
        <div><dt>Output tokens</dt><dd id="output-tokens">{format(data.usage.outputTokens)}</dd></div>
        <div><dt>Requests with usage</dt><dd>{format(data.usage.knownRequests)} known / {format(data.usage.unknownRequests)} unknown</dd></div>
        <div><dt>Nominal USD estimate</dt><dd>{data.usage.costUsd === null ? "Unknown / not an invoice" : `$${data.usage.costUsd.toFixed(4)}`}</dd></div>
      </dl><p className="micro">Known ledger usage only; missing values are not zero. Copilot uses allowance/credits, not Azure token prices. SDK retries may add inference calls.</p></Fold>
    </div>
    <Fold id="token-breakdown" title="Tokens and performance by model and condition" folds={folds}>
      <p className="eyebrow">WHOLE-EXECUTION USAGE</p><h3>Unique generation usage by model</h3>
      <p className="micro">All cloud/IaC targets. Each saved generation is counted once, including each shared initial candidate once. Missing usage is unknown, not zero. Token totals above and below are observed subtotals when usage is incomplete.</p>
      <Table caption="Unique execution token usage by model" bodyId="model-token-rows" headings={["Model", "Requests", "Input tokens", "Output tokens", "Total tokens", "Usage coverage", "Generation time"]}>
        {data.usage.byModel.map(value => <tr key={value.model}><td>{value.model}</td><td>{format(value.requests)}</td><td>{format(value.inputTokens)}</td>
          <td>{format(value.outputTokens)}</td><td>{format(value.totalTokens)}</td><td>{format(value.knownRequests)} known / {format(value.unknownRequests)} unknown</td><td>{duration(value.generationSeconds)}</td></tr>)}
      </Table>
      <h3>Workflow-attributed usage by model and condition</h3>
      <p className="micro">Completed workflows across all targets. Each condition includes its shared initial candidate. Do not sum these rows as an execution or billing total. Mean elapsed includes generation, SDK overhead and validation. Copilot dollar costs are unknown; tokens are a usage measure, not an invoice.</p>
      <Table caption="Workflow-attributed tokens and performance by model and condition" bodyId="condition-token-rows" headings={["Model", "Condition", "Workflows", "Input tokens", "Output tokens", "Total tokens", "Usage coverage", "Mean elapsed"]}>
        {data.usage.byModelCondition.map(value => <tr key={`${value.model}/${value.arm}`}><td>{value.model}</td><td>{labels[value.arm]}</td><td>{format(value.workflows)}</td>
          <td>{format(value.inputTokens)}</td><td>{format(value.outputTokens)}</td><td>{format(value.totalTokens)}</td>
          <td>{format(value.knownRequests)} known / {format(value.unknownRequests)} unknown</td><td>{duration(value.meanElapsedSeconds)}</td></tr>)}
      </Table>
    </Fold>
    <Fold id="workflows" title="Completed workflows" folds={folds}>
      <div className="section-heading"><p className="eyebrow">ARTIFACT-LEVEL RESULTS</p><div className="filters">
        <label htmlFor="scenario-filter">Scenario<select id="scenario-filter" value={selectedScenario} onChange={event => setScenario(event.target.value)}>
          <option value="">All scenarios</option>{data.scenarios.map(value => <option key={value.scenario}>{value.scenario}</option>)}</select></label>
        <label htmlFor="outcome-filter">Outcome<select id="outcome-filter" value={outcome} onChange={event => setOutcome(event.target.value)}>
          <option value="">All outcomes</option><option value="attention">Needs attention</option><option value="passed">Compiler/provider passed</option><option value="unassessed">Awaiting human review</option></select></label>
      </div></div>
      <p id="row-count" className="micro">{rows.length} saved condition workflows shown. Shared initial candidates are paired, not independent observations.</p>
      <Table caption="Saved outcomes and diagnostics for each condition workflow" bodyId="trial-rows" className="workflow-scroll" headings={["Scenario / rep", "Model", "Condition", "Compile / validate", "Outcome / evidence"]}>
        {rows.map(value => <tr key={`${value.trialIndex}/${value.arm}`}><td>{value.scenario} / {value.repetition}<span className="micro"> / {value.variant ?? "original"}</span></td><td>{value.model}</td><td>{labels[value.arm]}</td>
          <td><Badge status={value.compilation} /></td>
          <td><Badge status={value.accepted === null ? "Awaiting human review" : value.accepted ? "Accepted" : "Not accepted"} />
            <p className="micro">{value.explanation}</p>{value.operationalError && <p className="micro">Operational error</p>}
            <button type="button" className="explain-button" onClick={() => {
              folds.setOpen("workflow-detail", true);
              setDetail({ run: data.run, trial: String(value.trialIndex), arm: value.arm });
            }}>Explain outcome</button>
          </td></tr>)}
      </Table>
    </Fold>
    {!!warnings.length && <Fold id="warnings" title="Data availability warnings" folds={folds} className="notice">{warnings.map(warning => <p key={warning}>{warning}</p>)}</Fold>}
    {detail && <Fold id="workflow-detail" title="Workflow outcome explanation" folds={folds}><WorkflowDetail selection={detail} onClose={() => setDetail(null)} /></Fold>}
    <Fold id="saved-evidence" title="Saved evidence" className="panel footer" folds={folds}>
      <p id="run-path" className="micro mono">results/{data.run}</p><nav aria-label="Download saved evidence">
        <a href="/api/download/manifest" download>Manifest</a><a href="/api/download/calls" download>Call ledger</a>
        <a id="summary-link" href="/api/download/summary" download aria-disabled={!data.summaryAvailable} tabIndex={data.summaryAvailable ? 0 : -1}
          onClick={event => { if (!data.summaryAvailable) event.preventDefault(); }}>{data.summaryAvailable ? "Final summary" : active ? "Summary pending" : "No final summary"}</a>
      </nav>
    </Fold>
    <Fold id="best-condition" title="Best condition for selected models" folds={folds}><BestCondition snapshot={data} state={comparison} /></Fold>
    <p className="footnote">Polling reads local artifacts only. A recorded "started" status is not a process heartbeat. Preliminary differences are not significance tests.</p>
  </div>;
}
