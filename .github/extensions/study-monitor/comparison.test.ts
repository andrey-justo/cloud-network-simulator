import assert from "node:assert/strict";
import test from "node:test";
import { poolConditions, rankConditions } from "../../../src/network_simulation/web/client/comparison.ts";
import type { ConditionStats } from "../../../src/network_simulation/web/client/types.ts";
import { METRICS } from "../../../src/network_simulation/web/client/comparison.ts";

function value(evaluated: number, passed: number, overrides: Partial<ConditionStats> = {}) {
  return {
    evaluated, accepted: 0, acceptanceUnknown: evaluated,
    compilationPassed: passed, compilationUnknown: 0, visiblePassed: passed,
    generationFailures: 0, operationalErrors: 0, meanAttempts: 1, meanElapsedSeconds: 10,
    ...overrides,
  };
}
function group(evaluated: number, passed: number, overrides: Partial<ConditionStats> = {}) {
  return { completed: evaluated, total: evaluated, conditions: {
    one_shot: value(evaluated, passed, overrides),
    tool_feedback: value(evaluated, passed, overrides),
  }};
}

test("pools two conditions with weighted means instead of averaged percentages", () => {
  const pooled = poolConditions([group(100, 10), group(1, 1, {meanAttempts: 5, meanElapsedSeconds: 110})]);
  assert.deepEqual(Object.keys(pooled.conditions), ["one_shot", "tool_feedback"]);
  assert.equal(pooled.completed, 101);
  assert.equal(pooled.conditions.one_shot.compilationPassed, 11);
  assert.equal(pooled.conditions.one_shot.meanAttempts, 105 / 101);
  assert.equal(pooled.conditions.one_shot.meanElapsedSeconds, 1110 / 101);
});
test("empty selections and unknown compiler evidence cannot fabricate a winner", () => {
  const empty = poolConditions([]);
  assert.equal(empty.conditions.one_shot.meanElapsedSeconds, null);
  assert.deepEqual(rankConditions(empty.conditions, "compilationPassed").best, []);
  const pooled = poolConditions([group(5, 4, {compilationUnknown: 1})]);
  assert.match(rankConditions(pooled.conditions, "compilationPassed").reason ?? "", /Unknown/);
});
test("unassessed requirements cannot become a selectable scoring metric", () => {
  const pooled = poolConditions([group(5, 4)]);
  assert.equal(pooled.conditions.one_shot.acceptanceUnknown, 5);
  // @ts-expect-error Exercise rejection of metrics received outside the typed API.
  assert.throws(() => rankConditions(pooled.conditions, "accepted"), RangeError);
  // @ts-expect-error Exercise rejection of obsolete metrics.
  assert.throws(() => rankConditions(pooled.conditions, "structuralAccepted"), RangeError);
});
test("higher compiler pass rates rank best without an intermediate condition", () => {
  const ranks = rankConditions({one_shot: value(3, 1), tool_feedback: value(6, 4)}, "compilationPassed");
  assert.deepEqual(ranks.best, ["tool_feedback"]);
  assert.deepEqual(ranks.worst, ["one_shot"]);
  assert.equal(ranks.entries.tool_feedback.arrow, "\u2191");
  assert.equal(ranks.entries.one_shot.kind, "worst");
});
test("exact ties and all-zero failures remain neutral", () => {
  const conditions = {one_shot: value(4, 2), tool_feedback: value(6, 3)};
  for (const metric of METRICS) {
    assert.ok(Object.values(rankConditions(conditions, metric).entries).every(entry => entry.kind === "tie" && entry.arrow === "="));
  }
});
test("lower operational error rates rank best with down arrows", () => {
  const ranks = rankConditions({
    one_shot: value(10, 5, {operationalErrors: 1}),
    tool_feedback: value(10, 5, {operationalErrors: 2}),
  }, "operationalErrors");
  assert.equal(ranks.entries.one_shot.kind, "best");
  assert.equal(ranks.entries.one_shot.arrow, "\u2193");
  assert.equal(ranks.entries.tool_feedback.arrow, "\u2191");
});
test("rounded display percentages do not manufacture ties", () => {
  const ranks = rankConditions({one_shot: value(3000, 1), tool_feedback: value(4000, 1)}, "compilationPassed");
  assert.equal(ranks.entries.one_shot.kind, "best");
  assert.equal(ranks.entries.tool_feedback.kind, "worst");
});
test("exact cross products preserve ranks beyond floating-point precision", () => {
  const n = Number.MAX_SAFE_INTEGER;
  const ranks = rankConditions({one_shot: value(n, n - 1), tool_feedback: value(n - 1, n - 2)}, "compilationPassed");
  assert.deepEqual(ranks.best, ["one_shot"]);
  assert.deepEqual(ranks.worst, ["tool_feedback"]);
});
test("unknown means and invalid count inputs remain explicit", () => {
  assert.equal(poolConditions([group(2, 1, {meanElapsedSeconds: null})]).conditions.one_shot.meanElapsedSeconds, null);
  assert.throws(() => poolConditions([group(2, 1, {compilationPassed: -1})]), RangeError);
});
