import { readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

const source = new URL("../.github/extensions/study-monitor/extension.ts", import.meta.url);
const target = new URL("../.github/extensions/study-monitor/extension.mjs", import.meta.url);
const { outputText } = ts.transpileModule(await readFile(source, "utf8"), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    verbatimModuleSyntax: true,
  },
});
await writeFile(target, `// Generated from extension.ts by npm run build; do not edit.\n${outputText}`, "utf8");
