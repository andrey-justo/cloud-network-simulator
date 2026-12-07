import { createMonitor } from "./monitor.ts";
import { createController } from "./controller.ts";
import type { RunParameters } from "./client/types.ts";
import { errorMessage } from "./errors.ts";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) throw new Error("The study dashboard requires Node.js 22.18 or newer.");

let input = "";
for await (const chunk of process.stdin) input += chunk;
const startup: { workspace: string; python: string; parameters?: Partial<RunParameters>; execute?: boolean } = JSON.parse(input);
const controller = createController(startup.workspace, startup.python, {defaultConfig:startup.parameters?.config, parameters:startup.parameters});
const monitor = await createMonitor(startup.workspace, {
  run: startup.parameters?.source_run, controller,
  onError: error => { process.stderr.write(`${errorMessage(error)}\n`); },
});
process.stdout.write(`${JSON.stringify({url:monitor.url})}\n`);
if (startup.execute) {
  const preview = await controller.plan(startup.parameters);
  await controller.start({plan_id:preview.plan_id, confirmed:true});
}
async function shutdown() {
  controller.close();
  await monitor.close();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
