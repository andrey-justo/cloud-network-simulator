import { useState } from "react";
import { ARMS } from "./types";
import type { Snapshot } from "./types";
import { COMPARISON_METRICS, CONDITION_LABELS as labels, METRICS, poolConditions, rankConditions } from "./comparison";
import type { Metric, Rank } from "./comparison";
import { duration, format, percent, Table } from "./ui";

function RankBadge({ rank }: { rank: Rank }) {
  return <span className={`rank-badge rank-${rank.kind}`} title={rank.reason}>
    <span aria-hidden="true">{rank.arrow}</span><span>{rank.label}</span>
  </span>;
}
export function useComparison(snapshot: Snapshot) {
  const [metric, setMetric] = useState<Metric>("compilationPassed");
  const [selection, setSelection] = useState<string[] | null>(null);
  const models = snapshot.models.filter(model => selection === null || selection.includes(model.model));
  return { metric, setMetric, models, setSelection };
}
export type ComparisonState = ReturnType<typeof useComparison>;
export function ScenarioComparison({ snapshot, state }: { snapshot: Snapshot; state: ComparisonState }) {
  const { metric, setMetric, models, setSelection } = state;
  const definition = COMPARISON_METRICS[metric];
  const names = models.map(model => model.model);
  return <>
    <div className="section-heading"><p className="eyebrow">SCENARIO COMPARISON</p>
      <label htmlFor="comparison-metric">Metric<select id="comparison-metric" value={metric}
        onChange={event => { const selected = METRICS.find(key => key === event.target.value); if (selected) setMetric(selected); }}>
        {METRICS.map(key => <option key={key} value={key}>{COMPARISON_METRICS[key].label}
          </option>)}
      </select></label></div>
    <fieldset className="comparison-model-filter"><legend>Models (multi-select)</legend>
      <div id="comparison-model-options" className="comparison-model-options">{snapshot.models.map(({ model }) =>
        <label key={model} className="toggle model-choice"><input type="checkbox" value={model} checked={names.includes(model)}
          onChange={event => setSelection(event.target.checked ? [...names, model] : names.filter(name => name !== model))} /><span>{model}</span></label>)}</div>
      <div className="comparison-selection-actions"><button id="comparison-all-models" onClick={() => setSelection(null)}>All models</button>
        <button id="comparison-clear-models" onClick={() => setSelection([])}>Clear selection</button></div>
    </fieldset>
    <p id="comparison-selection" className="micro" aria-live="polite">{names.length
      ? `Pooling ${names.length} selected model(s) for ${snapshot.target}: ${names.join(", ")}.`
      : "Select at least one model. No results are pooled or ranked for an empty selection."}</p>
    <p id="scenario-comparison-note" className="micro">{definition.label}: {definition.description} Each condition cell sums the selected models' completed repetitions for that scenario.</p>
    {!!names.length && <div className="table-scroll"><table id="scenario-comparison">
      <caption className="sr-only">Selected metric counts and percentages by scenario, model and condition</caption>
      <thead><tr><th scope="col" rowSpan={2}>Scenario</th><th colSpan={ARMS.length} scope="colgroup">Selected models pooled ({names.length})</th></tr>
        <tr>{ARMS.map(arm => <th key={arm} scope="col">{labels[arm]}</th>)}</tr></thead>
      <tbody>{snapshot.scenarios.map(scenario => {
        const group = poolConditions(scenario.models.filter(model => names.includes(model.model)));
        const ranks = rankConditions(group.conditions, metric);
        return <tr key={scenario.scenario}><th scope="row">{scenario.scenario}</th>{ARMS.map(arm => {
          const value = group.conditions[arm];
          const unknown = definition.unknown ? value[definition.unknown] : 0;
          return <td key={arm} className="scenario-metric-cell" data-scenario={scenario.scenario} data-models={JSON.stringify(names)}
            data-condition={arm} title={`${scenario.scenario} / pooled ${names.join(", ")} / ${labels[arm]} / ${definition.label}`}>
            <strong>{value.evaluated && unknown === value.evaluated ? "Unassessed / unknown"
              : value.evaluated ? `${value[metric]} / ${value.evaluated} (${percent(value[metric], value.evaluated)})`
                : group.total ? "Not evaluated" : "Not scheduled"}</strong>
            {group.completed < group.total && <p className="micro">{group.completed} / {group.total} planned trials completed</p>}
            {!!unknown && <p className="micro">{unknown} unknown / blocked; not counted as passed</p>}
            <RankBadge rank={ranks.entries[arm]} />
          </td>;
        })}</tr>;
      })}</tbody></table></div>}
    <p className="micro">Selected models are pooled by summing counts and denominators, not averaging percentages. Green = best, red = worst within a scenario; failure metrics prefer lower rates. Ties are explicit and unknown evidence prevents ranking. Arrows use unrounded rates, not statistical significance. Other model/workflow filters do not change this comparison.</p>
  </>;
}
export function BestCondition({ snapshot, state }: { snapshot: Snapshot; state: ComparisonState }) {
  const { metric, models } = state;
  const pooled = poolConditions(models);
  const ranks = rankConditions(pooled.conditions, metric);
  const definition = COMPARISON_METRICS[metric];
  const best = ranks.best[0] ? pooled.conditions[ranks.best[0]] : null;
  const result = !models.length ? "Select at least one comparison model to identify the best observed condition."
    : ranks.reason ? `No recommendation yet: ${ranks.reason}`
      : best && metric === "compilationPassed" && !best.compilationPassed ? "No condition produced a compiler/provider-valid outcome in the selected completed trials."
        : best && ranks.best.length > 1 ? `No unique best condition: ${ranks.best.map(arm => labels[arm]).join(", ")} are tied at ${best[metric]} / ${best.evaluated} (${percent(best[metric], best.evaluated)}) for ${definition.label}.`
          : best ? `${labels[ranks.best[0]]} has the ${definition.lowerIsBetter ? "lowest" : "highest"} observed rate for ${definition.label}: ${best[metric]} / ${best.evaluated} (${percent(best[metric], best.evaluated)}). This ranks only the selected metric, not overall requirement satisfaction or performance on a new run.` : "";
  return <>
    <p className="eyebrow">BEST OBSERVED CONDITION</p><p id="best-condition-summary" className="notice" aria-live="polite">{result}</p>
    <p id="best-condition-scope" className="micro">{models.length
      ? `${snapshot.target} / ${models.map(model => model.model).join(", ")} / all ${snapshot.scenarios.length} scenarios / ${pooled.completed} of ${pooled.total} planned paired trials completed.`
      : "No models selected."}</p>
    <Table caption="Conditions ranked by the selected comparison metric, pooled across selected models and all scenarios"
      headings={["Condition", definition.label, "Observed rank", "Mean attempts", "Mean elapsed", "Operational errors"]}>
      {!!models.length && ARMS.map(arm => {
        const value = pooled.conditions[arm];
        return <tr key={arm} data-condition={arm}><td>{labels[arm]}</td>
          <td>{definition.unknown && value[definition.unknown] ? "Unassessed / unknown" : `${value[metric]} / ${value.evaluated} (${percent(value[metric], value.evaluated)})`}</td>
          <td><RankBadge rank={ranks.entries[arm]} /></td><td>{value.meanAttempts?.toFixed(2) ?? "Unknown"}</td>
          <td>{duration(value.meanElapsedSeconds)}</td><td>{format(value.operationalErrors)} / {value.evaluated}</td></tr>;
      })}
    </Table>
    <p className="micro">Ranking follows the selected compiler/provider or failure metric. Requirement satisfaction remains unassessed. Ties are not broken using latency or attempts. Conditions share initial candidates. These descriptive results do not establish significance, runtime correctness or general model superiority.</p>
  </>;
}
