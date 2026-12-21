// Run: node --import ./evals/register.mjs evals/run.ts [claim ids]
// Writes one JSON file per claim and method in evals/results. A finished file is never run again.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { seedClaims } from "@/data";
import { labels } from "@/data/labels";
import { runClaim } from "@/engine/pipeline";
import { getModel } from "@/engine/model";
import { runPlain } from "./baseline";

delete process.env.ANTHROPIC_API_KEY; // the cli mode only
const model = getModel();
if (!model || model.mode !== "cli") throw new Error("The cli model is not available");

// Held-out claims for both methods. Two dev claims for the engine only.
const DEV = ["C-0412", "C-0388"];
const only = process.argv.slice(2);
const todo = labels.filter((l) => (l.split === "heldout" || DEV.includes(l.claimId)) && (!only.length || only.includes(l.claimId)));

mkdirSync(new URL("./results", import.meta.url), { recursive: true });
const file = (method: string, id: string) => new URL(`./results/${method}-${id}.json`, import.meta.url);

for (const l of todo) {
  const claim = seedClaims.find((c) => c.id === l.claimId)!;
  for (const method of ["noletter", "plain"]) {
    if (method === "plain" && l.split === "dev") continue;
    if (existsSync(file(method, claim.id))) continue;
    console.log(`${method} ${claim.id} ...`);
    const out = method === "noletter" ? await runClaim(claim, { model }) : await runPlain(claim, model);
    if ("errors" in out && out.errors.length) throw new Error(`${claim.id} failed: ${out.errors[0]}`);
    writeFileSync(file(method, claim.id), JSON.stringify(out, null, 2));
    console.log(`  saved`);
  }
}
