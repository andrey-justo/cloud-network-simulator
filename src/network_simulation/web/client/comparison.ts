import { ARMS } from "./types.ts";
import type { Arm, ConditionGroup, Conditions, ConditionStats } from "./types.ts";

export const CONDITION_LABELS: Record<Arm, string> = {
  one_shot: "One-shot", tool_feedback: "Diagnostic-guided refinement",
};
type UnknownCount = "compilationUnknown";
export type Metric = "compilationPassed" | "generationFailures" | "operationalErrors";
interface MetricDefinition {
  label: string;
  description: string;
  unknown?: UnknownCount;
  lowerIsBetter?: boolean;
}
export const COMPARISON_METRICS: Record<Metric, MetricDefinition> = {
  compilationPassed: { label: "Compilation / validation passed", description: "Final Bicep compiled to ARM or Terraform passed schema validation for the selected target.", unknown: "compilationUnknown" },
  generationFailures: { label: "Generation failures", description: "Workflows whose final generation failed. A lower percentage is better.", lowerIsBetter: true },
  operationalErrors: { label: "Operational errors", description: "Workflows with an execution or validator operational error. A lower percentage is better.", lowerIsBetter: true },
};
export const METRICS: Metric[] = ["compilationPassed", "generationFailures", "operationalErrors"];
const counts = ["evaluated", "accepted", "acceptanceUnknown", "compilationPassed", "compilationUnknown",
  "visiblePassed", "generationFailures", "operationalErrors"] as const;
function mapArms<T>(map: (arm: Arm) => T): Record<Arm, T> {
  return { one_shot: map("one_shot"), tool_feedback: map("tool_feedback") };
}
function addCount(left: number, right: number): number {
  if (!Number.isSafeInteger(right) || right < 0 || !Number.isSafeInteger(left + right)) throw new RangeError("Invalid or overflowing comparison count.");
  return left + right;
}
export function poolConditions(groups: ConditionGroup[]): ConditionGroup {
  const completed = groups.reduce((sum, group) => addCount(sum, group.completed), 0);
  const total = groups.reduce((sum, group) => addCount(sum, group.total), 0);
  const conditions = mapArms(arm => {
    const values = groups.map(group => group.conditions[arm]);
    const result: ConditionStats = {
      evaluated: 0, accepted: 0, acceptanceUnknown: 0, compilationPassed: 0, compilationUnknown: 0,
      visiblePassed: 0, generationFailures: 0, operationalErrors: 0,
      meanAttempts: null, meanElapsedSeconds: null,
    };
    for (const field of counts) result[field] = values.reduce((sum, value) =>
      addCount(sum, field === "acceptanceUnknown" ? value[field] ?? 0 : value[field]), 0);
    for (const field of ["meanAttempts", "meanElapsedSeconds"] as const) {
      const observed = values.filter(value => value.evaluated > 0);
      result[field] = result.evaluated && observed.every(value => value[field] !== null && Number.isFinite(value[field]) && value[field] >= 0)
        ? observed.reduce((sum, value) => sum + Number(value[field]) * value.evaluated, 0) / result.evaluated : null;
    }
    return result;
  });
  return { completed, total, conditions };
}
function compareRates(left: ConditionStats, right: ConditionStats, metric: Metric): number {
  const difference = BigInt(left[metric]) * BigInt(right.evaluated) - BigInt(right[metric]) * BigInt(left.evaluated);
  return difference > 0n ? 1 : difference < 0n ? -1 : 0;
}
export interface Rank {
  kind: "unavailable" | "tie" | "best" | "worst" | "middle";
  label: string;
  arrow: string;
  reason?: string;
}
export function rankConditions(conditions: Conditions, metric: Metric): {
  best: Arm[]; worst: Arm[]; reason: string | null; entries: Record<Arm, Rank>;
} {
  const definition = COMPARISON_METRICS[metric];
  if (!definition) throw new RangeError("Unknown comparison metric.");
  const unknown = definition.unknown;
  const reason = ARMS.some(arm => !conditions[arm].evaluated)
    ? "All conditions need completed observations before ranking."
    : unknown && ARMS.some(arm => conditions[arm][unknown] > 0)
      ? "Unknown or blocked evidence could change this ranking." : null;
  if (reason) return { best: [], worst: [], reason, entries: mapArms(() => ({ kind: "unavailable", label: "Not ranked", arrow: "", reason })) };
  const sorted = [...ARMS].sort((a, b) => compareRates(conditions[a], conditions[b], metric) * (definition.lowerIsBetter ? 1 : -1));
  const best = ARMS.filter(arm => compareRates(conditions[arm], conditions[sorted[0]], metric) === 0);
  const worst = ARMS.filter(arm => compareRates(conditions[arm], conditions[sorted[sorted.length - 1]], metric) === 0);
  const entries = mapArms<Rank>(arm => {
    if (best.length === ARMS.length) return { kind: "tie", label: "All tied", arrow: "=" };
    if (best.includes(arm)) return { kind: "best", label: best.length > 1 ? "Best (tie)" : "Best", arrow: definition.lowerIsBetter ? "\u2193" : "\u2191" };
    if (worst.includes(arm)) return { kind: "worst", label: worst.length > 1 ? "Worst (tie)" : "Worst", arrow: definition.lowerIsBetter ? "\u2191" : "\u2193" };
    return { kind: "middle", label: "Middle", arrow: "\u2194" };
  });
  return { best, worst, entries, reason: null };
}
