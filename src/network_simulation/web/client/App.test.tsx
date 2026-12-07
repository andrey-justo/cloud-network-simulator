import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { ARMS } from "./types";
import type { Conditions, EnabledControl, Preview, Snapshot, WorkflowDetail } from "./types";

function conditions(): Conditions {
  const value = {
    evaluated: 1, accepted: 0, acceptanceUnknown: 1, compilationPassed: 1, compilationUnknown: 0,
    visiblePassed: 1, generationFailures: 0, operationalErrors: 0,
    meanAttempts: 1, meanElapsedSeconds: 10,
  };
  return { one_shot: { ...value }, tool_feedback: { ...value } };
}
function fixture(): Snapshot {
  const models = ["model-a", "model-b"].map(model => ({ model, completed: 1, total: 1, conditions: conditions() }));
  return {
    run: "human-requirements/study-test", target: "azure-bicep", targets: ["azure-bicep", "aws-terraform", "gcp-terraform"],
    status: "completed", assessmentMode: "human_review", securityCheckIds: [], checkovEnabled: true, cloudEnabled: false,
    completed: 2, total: 2, executionCompleted: 4, executionTotal: 4,
    createdAt: "2026-10-25T19:00:00Z", completedAt: "2026-10-25T19:01:00Z",
    observedAt: "2026-10-25T19:01:00Z", updatedAt: "2026-10-25T19:01:00Z", generationRequests: 2,
    maximumGenerationRequests: 18, activeJob: null, conditions: conditions(), models,
    scenarios: [{ scenario: "NET-11--azure-bicep", completed: 2, total: 2, feedback: conditions().tool_feedback, models }],
    trials: ARMS.map(arm => ({
      trialIndex: 0, scenario: "NET-11--azure-bicep", model: "model-a", repetition: 1, arm,
      accepted: null, explanation: "Human requirement review pending.", operationalError: false, generationFailed: false,
      compilation: "passed",
    })),
    warnings: [], summaryAvailable: true,
    usage: { inputTokens: 100, outputTokens: 50, knownRequests: 1, unknownRequests: 1, costUsd: null,
      byModel: [{ model: "model-a", requests: 2, inputTokens: 100, outputTokens: 50, totalTokens: 150, knownRequests: 1, unknownRequests: 1, generationSeconds: 10 }],
      byModelCondition: [{ model: "model-a", arm: "one_shot", workflows: 1, inputTokens: 100, outputTokens: 50, totalTokens: 150, knownRequests: 1, unknownRequests: 0, meanElapsedSeconds: 10 }] },
  };
}
const settings = { models: ["model-a"], targets: ["azure-bicep"], scenarios: ["NET-11"], repetitions: 1, max_iterations: 5, random_seed: 1729, max_tokens: 12000, robustness_variants: 0 };
function control(): EnabledControl {
  return { enabled: true, configs: [{ config: "configs/test.yaml", ...settings }], defaultConfig: "configs/test.yaml", job: null };
}
const preview: Preview = {
  plan_id: "preview-one", completed: 0, total: 1, maximum_new_generation_requests: 5, workflows: 2,
  targets: ["azure-bicep"], note: "No model calls made.", execution_blockers: [], skipped_variants: [],
  scenario_count: 1, implementation_count: 4,
  scenario_target_matrix: [
    { scenario_id: "NET-11", target: "azure-bicep", cloud: "azure", method: "bicep" },
    { scenario_id: "NET-11", target: "azure-terraform", cloud: "azure", method: "terraform" },
    { scenario_id: "NET-11", target: "aws-terraform", cloud: "aws", method: "terraform" },
    { scenario_id: "NET-11", target: "gcp-terraform", cloud: "gcp", method: "terraform" },
  ],
};
function mockServer(options: { state?: Snapshot; control?: EnabledControl | { enabled: false }; plan?: Preview } = {}) {
  let state = options.state ?? fixture();
  let fail = false;
  const calls: { url: string; input: unknown }[] = [];
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    const input: unknown = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, input });
    if (fail && url.startsWith("/api/state")) throw new Error("Connection lost");
    let response: unknown;
    if (url === "/api/runs") response = [{ run: state.run, completed: 2, total: 2, status: state.status }];
    else if (url.startsWith("/api/state")) {
      const target = new URL(url, "http://localhost").searchParams.get("target");
      const variant = new URL(url, "http://localhost").searchParams.get("variant");
      response = { ...state, target: target ?? state.target, variant: variant ?? state.variant };
    } else if (url === "/api/control") response = options.control ?? { enabled: false };
    else if (url === "/api/plan") response = options.plan ?? preview;
    else if (url === "/api/models") response = { models: ["model-a", "model-b"], provider: "copilot", generation_requests: 0 };
    else if (url === "/api/settings") response = settings;
    else if (url === "/api/start" || url === "/api/select") response = {};
    else if (url.startsWith("/api/detail?")) response = {
      scenario: "NET-11--azure-bicep", model: "model-a", repetition: 1, arm: "one_shot", accepted: null,
      summary: "Human review pending.", attempts: 1, attemptLimit: 1,
      gates: [{ name: "Bicep compilation", status: "passed", description: "Not deployed." }],
      checks: [], stopping: "One-shot uses one generation.", sharedInitial: "Initial candidate is shared.",
      policyFailures: ["A recorded diagnostic"], warnings: [], artifacts: [["bicep", "Bicep candidate"]],
    } satisfies WorkflowDetail;
    else throw new Error(`Unexpected API request: ${url}`);
    return { ok: true, json: async () => response };
  });
  vi.stubGlobal("fetch", fetch);
  return { calls, fetch, setState: (value: Snapshot) => { state = value; }, fail: () => { fail = true; } };
}
async function ready() {
  await screen.findByText("2 / 2", { selector: "#trial-count" });
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Refresh now" }).disabled).toBe(false));
}
async function openRunner() {
  await userEvent.click(screen.getByRole("button", { name: "Run / rerun" }));
  await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>("Models (comma-separated)").value).toBe("model-a"));
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Preview plan (no model calls)" }).disabled).toBe(false));
}
describe("React study dashboard", () => {
  it("selects prompt variants separately and sends no generation request", async () => {
    const state = {...fixture(),variant:"original",variants:["original","random-001"]};
    const server = mockServer({state});
    render(<App />);
    await ready();
    await userEvent.selectOptions(screen.getByLabelText("Prompt variant"),"random-001");
    await waitFor(() => expect(server.calls.some(call => call.url.includes("variant=random-001"))).toBe(true));
    expect(server.calls.some(call => call.url === "/api/start")).toBe(false);
  });
  it("preserves CLI model overrides when initializing the runner", async () => {
    const supplied = control();
    supplied.parameters = { operation: "new", models: ["model-b"] };
    mockServer({ control: supplied });
    render(<App />);
    await ready();
    await userEvent.click(screen.getByRole("button", { name: "Run / rerun" }));
    await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>("Models (comma-separated)").value).toBe("model-b"));
  });
  it("reports failed model discovery without changing the configured selection", async () => {
    const server = mockServer({ control: control() });
    const original = server.fetch.getMockImplementation()!;
    server.fetch.mockImplementation((url, init) => {
      if (url === "/api/models") return Promise.reject(new Error("Copilot authentication unavailable"));
      return original(url, init);
    });
    render(<App />);
    await ready();
    await openRunner();
    await userEvent.click(screen.getByRole("button", { name: "Discover Copilot models (no generation)" }));
    expect(await screen.findByText("Copilot authentication unavailable")).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>("Models (comma-separated)").value).toBe("model-a");
    expect(screen.queryByLabelText("Available Copilot models")).toBeNull();
  });
  it("discovers models only on request and invalidates authorization when selection changes", async () => {
    const server = mockServer({ control: control() });
    render(<App />);
    await ready();
    await openRunner();
    expect(server.calls.some(call => call.url === "/api/models")).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Discover Copilot models (no generation)" }));
    const picker = await screen.findByLabelText("Available Copilot models");
    expect(server.calls.find(call => call.url === "/api/models")?.input).toEqual({
      operation: "new", config: "configs/test.yaml", login: false,
    });
    await userEvent.click(screen.getByRole("button", { name: "Preview plan (no model calls)" }));
    await screen.findByText(new RegExp(`At most ${preview.maximum_new_generation_requests} new generation requests`));
    await userEvent.click(screen.getByRole("checkbox", { name: /I authorize/ }));
    await userEvent.deselectOptions(picker, "model-a");
    await userEvent.selectOptions(picker, "model-b");
    expect(screen.getByLabelText<HTMLInputElement>("Models (comma-separated)").value).toBe("model-b");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Start previewed execution" }).disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Preview plan (no model calls)" }));
    await waitFor(() => expect(server.calls.filter(call => call.url === "/api/plan").at(-1)?.input).toMatchObject({ models: ["model-b"] }));
    expect(server.calls.some(call => call.url === "/api/start")).toBe(false);
  });
  it("shows measured comparisons, preserves unassessed acceptance and never starts a run on load", async () => {
    const server = mockServer();
    render(<App />);
    await ready();
    expect(screen.getByLabelText<HTMLSelectElement>("Metric").value).toBe("compilationPassed");
    const matrix = screen.getByRole("table", { name: "Selected metric counts and percentages by scenario, model and condition" });
    expect(within(matrix).getAllByText("2 / 2 (100.0%)")).toHaveLength(2);
    expect(screen.queryByRole("option", { name: "Independent structural contract passed" })).toBeNull();
    expect(screen.queryByRole("option", { name: "Acceptance (unassessed)" })).toBeNull();
    expect(screen.getByText(/No unique best condition/)).toBeTruthy();
    expect(server.calls.some(call => call.url === "/api/start" || call.url === "/api/plan")).toBe(false);
    expect(screen.getByRole("link", { name: "Manifest" }).getAttribute("href")).toBe("/api/download/manifest");
  });
  it("pools selected models and does not invent a winner for an empty selection", async () => {
    mockServer();
    render(<App />);
    await ready();
    await userEvent.click(screen.getByRole("checkbox", { name: "model-b" }));
    expect(screen.getByText("Pooling 1 selected model(s) for azure-bicep: model-a.")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByRole("table", { name: "Selected metric counts and percentages by scenario, model and condition" })).toBeNull();
    expect(screen.getByText("Select at least one comparison model to identify the best observed condition.")).toBeTruthy();
  });
  it("preserves collapsed sections, model selections and workflow filters across refreshes", async () => {
    mockServer();
    const { container } = render(<App />);
    await ready();
    await userEvent.click(screen.getByRole("button", { name: "Collapse all sections" }));
    await waitFor(() => expect([...container.querySelectorAll("details.monitor-collapse")].every(element => !element.hasAttribute("open"))).toBe(true));
    await userEvent.click(screen.getByRole("button", { name: "Refresh now" }));
    await ready();
    expect([...container.querySelectorAll("details.monitor-collapse")].every(element => !element.hasAttribute("open"))).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Expand all sections" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "model-b" }));
    await userEvent.selectOptions(screen.getByLabelText("Outcome"), "unassessed");
    await userEvent.click(screen.getByRole("button", { name: "Refresh now" }));
    await ready();
    expect(screen.getByLabelText<HTMLInputElement>("model-b").checked).toBe(false);
    expect(screen.getByLabelText<HTMLSelectElement>("Outcome").value).toBe("unassessed");
  });
  it("retains the previous snapshot and shows a disconnection instead of claiming the runner is live", async () => {
    const server = mockServer();
    render(<App />);
    await ready();
    server.fail();
    await userEvent.click(screen.getByRole("button", { name: "Refresh now" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText("Disconnected / status unknown")).toBeTruthy();
    expect(screen.getByText("2 / 2", { selector: "#trial-count" })).toBeTruthy();
  });
  it.each(["aws-terraform", "gcp-terraform"])("loads workflow evidence and clears it when the target changes to %s", async target => {
    mockServer();
    render(<App />);
    await ready();
    await userEvent.click(screen.getAllByRole("button", { name: "Explain outcome" })[0]);
    expect(await screen.findByText("Unassessed: Human review pending.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Bicep candidate" }).getAttribute("href")).toContain("arm=one_shot");
    await userEvent.selectOptions(screen.getByLabelText("Cloud / IaC target"), target);
    await waitFor(() => expect(screen.queryByText("Unassessed: Human review pending.")).toBeNull());
    expect(screen.getByText(`STATIC ONLY / ${target} / original`)).toBeTruthy();
  });
  it("requires a preview and explicit authorization, and invalidates authorization after an edit", async () => {
    const server = mockServer({ control: control() });
    render(<App />);
    await ready();
    await openRunner();
    const start = screen.getByRole<HTMLButtonElement>("button", { name: "Start previewed execution" });
    expect(start.disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Preview plan (no model calls)" }));
    await screen.findByText(new RegExp(`At most ${preview.maximum_new_generation_requests} new generation requests`));
    expect(screen.getByText(/1 scenario definitions reused across 4 supported scenario\/target pairs/)).toBeTruthy();
    await userEvent.click(screen.getByText("Scenario / cloud / IaC method matrix"));
    const matrix = screen.getByRole("table", { name: "Scenario implementations by cloud and IaC method" });
    expect(within(matrix).getAllByText("NET-11")).toHaveLength(4);
    expect(within(matrix).getByText("gcp-terraform")).toBeTruthy();
    expect(start.disabled).toBe(true);
    await userEvent.click(screen.getByRole("checkbox", { name: /I authorize/ }));
    expect(start.disabled).toBe(false);
    fireEvent.change(screen.getByLabelText("Maximum output tokens"), { target: { value: "6000" } });
    expect(start.disabled).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /I authorize/ }).checked).toBe(false);
    expect(server.calls.filter(call => call.url === "/api/start")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Preview plan (no model calls)" }));
    await screen.findByText(new RegExp(`At most ${preview.maximum_new_generation_requests} new generation requests`));
    await userEvent.click(screen.getByRole("checkbox", { name: /I authorize/ }));
    await userEvent.click(start);
    await waitFor(() => expect(server.calls.filter(call => call.url === "/api/start")).toEqual([{ url: "/api/start", input: { plan_id: "preview-one", confirmed: true } }]));
  });
  it("keeps blocked plans unstartable and sends only frozen-source parameters for resume", async () => {
    const server = mockServer({ control: control(), plan: { ...preview, execution_blockers: ["Human review is not enabled."] } });
    render(<App />);
    await ready();
    await openRunner();
    await userEvent.selectOptions(screen.getByLabelText("Operation"), "resume");
    await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>("Models (comma-separated)").disabled).toBe(true));
    await userEvent.click(screen.getByRole("button", { name: "Preview plan (no model calls)" }));
    expect(await screen.findByText("Execution blocked: Human review is not enabled.")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /I authorize/ }).disabled).toBe(true);
    expect(server.calls.find(call => call.url === "/api/plan")?.input).toEqual({ operation: "resume", login: false, source_run: "human-requirements/study-test" });
  });
  it("displays an empty execution list without fabricating metrics", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: async () => url === "/api/runs" ? [] : url === "/api/control" ? { enabled: false } : { run: null, status: "empty", message: "No saved runs." } })));
    render(<App />);
    expect(await screen.findByText(/No executions found/)).toBeTruthy();
    expect(screen.queryByText("PAIRED TRIALS")).toBeNull();
  });
  it("polls every five seconds, respects auto-refresh and refreshes on visibility changes", async () => {
    vi.useFakeTimers();
    const server = mockServer();
    render(<App />);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    const requests = () => server.calls.filter(call => call.url.startsWith("/api/state")).length;
    const before = requests();
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(requests()).toBe(before + 1);
    fireEvent.click(screen.getByRole("checkbox", { name: "Auto-refresh / 5s" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
    expect(requests()).toBe(before + 1);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(requests()).toBe(before + 2);
  });
  it("ignores an obsolete detail response after closing the evidence panel", async () => {
    const server = mockServer();
    let resolve: (value: { ok: boolean; json: () => Promise<unknown> }) => void = () => { throw new Error("Request not started."); };
    const original = server.fetch.getMockImplementation()!;
    server.fetch.mockImplementation((url, init) => url.startsWith("/api/detail?")
      ? new Promise(done => { resolve = done; }) : original(url, init));
    render(<App />);
    await ready();
    await userEvent.click(screen.getAllByRole("button", { name: "Explain outcome" })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Close details" }));
    await act(async () => { resolve({ ok: true, json: async () => ({ summary: "Obsolete detail" }) }); });
    expect(screen.queryByText(/Obsolete detail/)).toBeNull();
  });
});
