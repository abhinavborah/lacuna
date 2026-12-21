// Prints the letter table and writes evals/letters/summary.json. Run after judge.ts.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { seedClaims } from "@/data";
import { labels } from "@/data/labels";
import type { JudgeFile } from "./judge";
import { letterKey } from "./letter-key";
import { CHECKS, matchLetters, scoreItem, type ItemScore } from "./letter-score";
import type { LetterRun } from "./letters";

/** The results folder, for example ROUND=letters-2. */
const ROUND = process.env.ROUND ?? "letters-1";

const PRICE_IN = 2 / 1e6; // the same price as the engine
const PRICE_OUT = 10 / 1e6;
const dir = new URL(`./${ROUND}/`, import.meta.url);
const files = readdirSync(dir);
const json = <T>(f: string) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as T;
const summary: Record<string, unknown> = {};
for (const method of ["lacuna", "plain"] as const) {
  const all: (ItemScore & { claim: string; run: number; provision: string | null })[] = [];
  let falseRows = 0, inT = 0, outT = 0, ms = 0;
  for (const f of files.filter((x) => x.startsWith(`${method}-`))) {
    const run = json<LetterRun>(f);
    const claim = seedClaims.find((c) => c.id === run.claimId)!;
    const label = labels.find((l) => l.claimId === run.claimId)!;
    const judged = json<JudgeFile>(`judge-${run.claimId}-${run.run}.json`);
    const at = matchLetters(run, label.items);
    falseRows += run.items.length - at.size;
    inT += run.inputTokens; outT += run.outputTokens; ms += run.durationMs;
    for (const l of label.items.filter((i) => i.tray === "needs_letter")) {
      const item = at.has(l.id) ? run.items[at.get(l.id)!] : undefined;
      const ref = `${method}:${l.id}`;
      const v = judged.reason[ref] && { reason: judged.reason[ref].pass, explains: judged.explains[ref].pass };
      all.push({ ...scoreItem(l, letterKey[claim.id][l.id], item, run, claim, v), claim: claim.id, run: run.run, provision: item?.provisionId ?? null });
    }
  }
  const runs = [...new Set(all.map((x) => x.run))].sort();
  const items = [...new Set(all.map((x) => `${x.claim} ${x.label}`))];
  const of = (k: string) => all.filter((x) => `${x.claim} ${x.label}` === k);
  const row = {
    ready: runs.map((r) => all.filter((x) => x.run === r && x.ready).length),
    items: items.length,
    readyInEveryRun: items.filter((k) => of(k).every((x) => x.ready)).length,
    sameResult: items.filter((k) => new Set(of(k).map((x) => JSON.stringify([x.checks, x.provision]))).size === 1).length,
    invented: all.filter((x) => x.invented).length,
    falseRows,
    checks: Object.fromEntries(CHECKS.map((c) => [c, all.filter((x) => x.checks[c]).length])),
    itemRuns: all.length,
    costUsd: Number((inT * PRICE_IN + outT * PRICE_OUT).toFixed(2)),
    minutes: Number((ms / 60000).toFixed(1)),
    failed: items.map((k) => ({ item: k, runs: of(k).filter((x) => !x.ready).map((x) => `${x.run}: ${CHECKS.filter((c) => !x.checks[c]).join(", ")}`) })).filter((x) => x.runs.length),
  };
  summary[method] = row;
  console.log(method, JSON.stringify({ ...row, failed: undefined }));
}
writeFileSync(new URL("summary.json", dir), JSON.stringify(summary, null, 2));
