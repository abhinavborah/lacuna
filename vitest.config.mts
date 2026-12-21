import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src"), "server-only": path.resolve(import.meta.dirname, "src/lib/server-only-stub.ts") } },
  test: { include: ["src/**/*.test.ts", "evals/**/*.test.ts"], env: { PGLITE_DIR: "memory://" } },
});
