import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { errors, registeredCanvases } from "./sdk-fixture.ts";

test("generated canvas entrypoint opens, reuses its monitor and closes without starting a worker", async () => {
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "@github/copilot-sdk/extension") {
        return { url: new URL("./sdk-fixture.ts", import.meta.url).href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    const entrypoint = new URL("./extension.mjs", import.meta.url).href;
    await import(entrypoint);
    assert.equal(registeredCanvases.length, 1);
    const canvas = registeredCanvases[0];
    const context = { instanceId: "typescript-smoke-test", input: {} };
    const first = await canvas.open(context);
    try {
      assert.match(first.url, /^http:\/\/127\.0\.0\.1:\d+$/);
      assert.equal((await fetch(first.url)).status, 200);
      assert.deepEqual(await canvas.open(context), first);
      const list = canvas.actions?.find(action => action.name === "list_runs");
      const progress = canvas.actions?.find(action => action.name === "get_progress");
      assert.ok(list && progress);
      assert.ok(Array.isArray(await list.handler(context)));
      const snapshot = await progress.handler(context);
      assert.ok(typeof snapshot === "object" && snapshot !== null && "run" in snapshot);
      assert.ok(!("trials" in snapshot));
      assert.deepEqual(errors, []);
    } finally {
      await canvas.onClose?.(context);
    }
    await assert.rejects(fetch(first.url));
    const progress = canvas.actions?.find(action => action.name === "get_progress");
    assert.ok(progress);
    await assert.rejects(Promise.resolve().then(() => progress.handler(context)), { message: "Open the study monitor first." });
  } finally {
    hooks.deregister();
  }
});
