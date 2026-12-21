// Lets Node run the app's TypeScript: "@/" paths, extensionless imports and the server-only stub.
import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function find(base) {
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (existsSync(c) && statSync(c).isFile()) return pathToFileURL(c).href;
  }
  return null;
}

export async function resolve(specifier, context, next) {
  let hit = null;
  if (specifier === "server-only") hit = find(path.join(root, "src/lib/server-only-stub"));
  else if (specifier.startsWith("@/")) hit = find(path.join(root, "src", specifier.slice(2)));
  else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) hit = find(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
  return hit ? { url: hit, shortCircuit: true } : next(specifier, context);
}
