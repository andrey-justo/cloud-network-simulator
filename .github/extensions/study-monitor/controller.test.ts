import assert from "node:assert/strict";
import test from "node:test";
import { createController } from "../../../src/network_simulation/web/controller.ts";
import type { WorkerCommand, WorkerResponse } from "../../../src/network_simulation/web/controller.ts";

interface WorkerCall { command: WorkerCommand; input: unknown }

test("model discovery forwards only an explicit request and never launches a run", async () => {
  const calls: WorkerCall[] = [];
  const controller = createController(".", "unused", {
    runWorker: async (command, input) => {
      calls.push({command,input});
      return {models:["model-a","model-b"],provider:"copilot",generation_requests:0};
    },
  });
  const input = {operation:"new",config:"configs/smoke-static.yaml",login:false};
  assert.deepEqual((await controller.models(input)).models,["model-a","model-b"]);
  assert.deepEqual(calls,[{command:"models",input}]);
});

test("execution requires a single-use, confirmed preview and blocks double starts", async () => {
  const calls: WorkerCall[] = [];
  let finish: (response: WorkerResponse) => void = () => assert.fail("Run worker did not start.");
  const controller = createController(".", "unused", {
    runWorker: async (command, input, onMessage) => {
      calls.push({command,input});
      if (command === "options") return {configs:[{config:"configs/smoke-static.yaml"}]};
      if (command === "plan") return {digest:"frozen",total:2};
      if (command === "run") {
        onMessage?.({event:"started",run:"ui-runs/study-mock"});
        return new Promise<WorkerResponse>(resolve => { finish = resolve; });
      }
      throw new Error(`Unexpected worker command: ${command}`);
    },
  });
  const input = {operation:"new",models:["model-a"]};
  const plan = await controller.plan(input);
  input.models.push("must-not-change-preview");
  await assert.rejects(controller.start({plan_id:plan.plan_id,confirmed:false}), {code:"confirmation_required"});
  assert.equal(calls.filter(c => c.command === "run").length, 0);
  await controller.start({plan_id:plan.plan_id,confirmed:true});
  await assert.rejects(controller.start({plan_id:plan.plan_id,confirmed:true}), {code:"already_running"});
  assert.deepEqual(calls.find(c => c.command === "run")?.input, {
    parameters: {operation:"new",models:["model-a"]}, expected_digest:"frozen",
  });
  assert.equal((await controller.state()).job?.run, "ui-runs/study-mock");
  finish({event:"finished"});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await controller.state()).job?.status, "completed");
  await assert.rejects(controller.start({plan_id:plan.plan_id,confirmed:true}), {code:"plan_expired"});
});

test("worker failures remain explicit and never look like successful execution", async () => {
  const controller = createController(".", "unused", {
    runWorker: async command => {
      if (command === "plan") return {digest:"frozen"};
      if (command === "options") return {configs:[]};
      throw Error("Authentication unavailable");
    },
  });
  const plan = await controller.plan({operation:"resume",source_run:"group/study-test"});
  await controller.start({plan_id:plan.plan_id,confirmed:true});
  await new Promise(resolve => setImmediate(resolve));
  const state = await controller.state();
  assert.equal(state.job?.status, "failed");
  assert.equal(state.job?.message, "Authentication unavailable");
});

test("an unimplemented requirements evaluator blocks paid execution even with confirmation", async () => {
  let runs = 0;
  const controller = createController(".", "unused", {
    runWorker: async command => {
      if (command === "plan") return {digest:"frozen",execution_blockers:["Requirements evaluator is not implemented."]};
      if (command === "options") return {configs:[]};
      if (command === "run") runs++;
      throw new Error(`Unexpected worker command: ${command}`);
    },
  });
  const plan = await controller.plan({operation:"new",config:"configs/multicloud-static.yaml"});
  await assert.rejects(controller.start({plan_id:plan.plan_id,confirmed:true}),
    {code:"execution_not_ready",message:"Requirements evaluator is not implemented."});
  assert.equal(runs, 0);
  assert.equal((await controller.state()).job, null);
});

test("malformed worker plans and options are explicit protocol errors", async () => {
  const controller = createController(".", "unused", {
    runWorker: async () => ({ digest: "", configs: undefined }),
  });
  await assert.rejects(controller.plan({}), {code:"worker_protocol"});
  await assert.rejects(controller.state(), {code:"worker_protocol"});
});
