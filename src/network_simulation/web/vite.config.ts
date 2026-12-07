import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const require = createRequire(import.meta.url);
export default defineConfig(({ mode }) => ({
  publicDir: false,
  define: mode === "test" ? {} : { "process.env.NODE_ENV": JSON.stringify("production") },
  esbuild: { jsx: "automatic" },
  build: {
    outDir: fileURLToPath(new URL("./public/assets", import.meta.url)),
    emptyOutDir: true,
    lib: {
      entry: fileURLToPath(new URL("./client/main.tsx", import.meta.url)),
      formats: ["es"],
      fileName: () => "app.js",
    },
    minify: true,
  },
  plugins: [{
    name: "bundled-dependency-licenses",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "THIRD_PARTY_LICENSES.txt",
        source: ["react", "react-dom", "scheduler"].map(name =>
          `${name}\n${readFileSync(join(dirname(require.resolve(`${name}/package.json`)), "LICENSE"), "utf8")}`
        ).join("\n\n"),
      });
    },
  }],
  test: {
    environment: "jsdom",
    include: ["src/network_simulation/web/client/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/network_simulation/web/client/test-setup.ts"],
    env: { NODE_ENV: "test" },
  },
}));
