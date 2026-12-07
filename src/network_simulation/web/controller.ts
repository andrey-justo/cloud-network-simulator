import { spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { MonitorError } from "./monitor.ts";
import { errorMessage } from "./errors.ts";
import type { RunParameters } from "./client/types.ts";

export interface WorkerResponse {
  [key: string]: unknown;
  configs?: { config: string }[];
  digest?: string;
  execution_blockers?: string[];
  error?: string;
  event?: string;
  run?: string;
  message?: string;
  status?: string;
}
export type WorkerCommand = "options" | "settings" | "models" | "plan" | "run";
export type RunWorker = (command: WorkerCommand, input: unknown, onMessage?: (message: WorkerResponse) => void) => Promise<WorkerResponse>;
interface ControllerOptions {
  defaultConfig?: string;
  parameters?: Partial<RunParameters>;
  runWorker?: RunWorker;
}
interface Job {
  id: string;
  status: "running" | "completed" | "failed";
  run: string | null;
  message: string | null;
}

export function createController(workspace: string, python: string, {defaultConfig, parameters, runWorker}: ControllerOptions = {}) {
  let job: Job | null = null;
  let child: Pick<ChildProcessWithoutNullStreams, "kill"> | null = null;
  let cachedOptions: Promise<WorkerResponse> | null = null;
  const plans = new Map<string, { input: unknown; digest: string; blockers: string[]; created: number }>();
  const worker: RunWorker = (command, input, onMessage) => {
    return new Promise<WorkerResponse>((resolve, reject) => {
      const process = spawn(python, ["-m", "network_simulation.ui_worker", "--workspace", workspace, command], {
        cwd: workspace, shell: false, windowsHide: true, stdio: ["pipe", "pipe", "inherit"],
      });
      if (command === "run") child = process;
      let buffer = "";
      let last: WorkerResponse | null = null;
      let error: MonitorError | null = null;
      process.stdout.setEncoding("utf8");
      process.stdout.on("data", data => {
        buffer += data;
        if (buffer.length > 1048576) {
          error = new MonitorError("worker_protocol", "Worker output exceeds its protocol limit.");
          process.kill();
          return;
        }
        let end;
        while ((end = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, end);
          buffer = buffer.slice(end + 1);
          if (!line.trim()) continue;
          try {
            const parsed: unknown = JSON.parse(line);
            if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
              throw new Error("Expected a worker response object.");
            }
            last = parsed as WorkerResponse;
            if (last.error) error = new MonitorError("execution_failed", last.error);
            onMessage?.(last);
          } catch (failure) {
            error = new MonitorError("worker_protocol", `Invalid worker response: ${errorMessage(failure)}`);
          };
        }
      });
      process.once("error", failure => reject(new MonitorError("worker_unavailable", `Python worker could not start: ${failure.message}. Configure the project venv or launch with python -m network_simulation.main --ui.`, 503)));
      process.stdin.on("error", failure => { error = new MonitorError("worker_input", failure.message); });
      process.once("close", code => {
        if (command === "run") child = null;
        if (error) reject(error);
        else if (code !== 0) reject(new MonitorError("worker_failed", last?.message ?? `Worker exited with code ${code}. See terminal diagnostics.`));
        else if (!last) reject(new MonitorError("worker_protocol", "Worker returned no result."));
        else resolve(last);
      });
      process.stdin.end(JSON.stringify(input));
    });
  }
  const invoke = runWorker ?? worker;
  return {
    async state() {
      cachedOptions ??= invoke("options", {}).catch(error => { cachedOptions = null; throw error; });
      const options = await cachedOptions;
      if (!Array.isArray(options.configs) || !options.configs.every(c => typeof c.config === "string")) {
        throw new MonitorError("worker_protocol", "Worker returned invalid configuration options.");
      }
      return {enabled:true, ...options, parameters, defaultConfig:defaultConfig ?? options.configs.find(c => c.config.endsWith("smoke-static.yaml"))?.config ?? options.configs[0]?.config, job};
    },
    settings: (input: unknown) => invoke("settings", input),
    models: (input: unknown) => invoke("models", input),
    async plan(input: unknown) {
      const preview = await invoke("plan", input);
      if (typeof preview.digest !== "string" || !preview.digest
        || (preview.execution_blockers !== undefined && (!Array.isArray(preview.execution_blockers)
          || !preview.execution_blockers.every(blocker => typeof blocker === "string")))) {
        throw new MonitorError("worker_protocol", "Worker returned an invalid plan preview.");
      }
      for (const [id, plan] of plans) if (Date.now() - plan.created > 900000) plans.delete(id);
      const oldest = plans.keys().next().value;
      if (plans.size >= 20 && oldest !== undefined) plans.delete(oldest);
      const id = randomUUID();
      plans.set(id, {input:structuredClone(input), digest:preview.digest, blockers:preview.execution_blockers ?? [], created:Date.now()});
      return {...preview, plan_id:id};
    },
    async start(input: unknown) {
      if (typeof input !== "object" || input === null || !("plan_id" in input) || typeof input.plan_id !== "string"
        || Object.keys(input).some(key => !["plan_id","confirmed"].includes(key)) || !("confirmed" in input) || input.confirmed !== true) {
        throw new MonitorError("confirmation_required", "Explicit confirmation of a previewed plan is required.", 400);
      }
      if (job?.status === "running") throw new MonitorError("already_running", "This dashboard already owns an active execution.", 409);
      const plan = plans.get(input.plan_id);
      if (!plan || Date.now() - plan.created > 900000) throw new MonitorError("plan_expired", "Preview again before starting.", 409);
      if (plan.blockers.length) throw new MonitorError("execution_not_ready", plan.blockers.join(" "), 409);
      plans.delete(input.plan_id);
      job = {id:randomUUID(), status:"running", run:null, message:null};
      const current = job;
      invoke("run", {parameters:plan.input, expected_digest:plan.digest}, message => {
        if (message.run) current.run = message.run;
        if (message.event === "finished") current.message = message.message ?? message.status ?? null;
      }).then(() => { current.status = "completed"; }, error => {
        current.status = "failed";
        current.message = errorMessage(error);
      });
      return {...current};
    },
    close() {
      if (child) child.kill();
    },
  };
}
