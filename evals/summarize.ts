// Run: node --import ./evals/register.mjs evals/summarize.ts
// Reads evals/results and writes src/features/tests/summary.json and src/runs/saved.json.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import type { RunResult } from "@/contract";
import { seedClaims } from "@/data";
import { labels } from "@/data/labels";
import type { PlainRun } from "./baseline";
import { resort } from "./resort";
import { mcnemar, score, wilson, type Found } from "./score";

const PRICE_IN = 2 / 1e6; // the same price as the engine
const PRICE_OUT = 10 / 1e6;
const read = <T>(method: string, id: string): T | null => {
  const f = new URL(`./results/${method}-${id}.json`, import.meta.url);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : null;
};
const METHODS = ["noletter", "plain"] as const;
type Method = (typeof METHODS)[number];
const heldout = labels.filter((l) => l.split === "heldout");
const cut = (s: string, n = 240) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

type Row = { claimId: string; name: string; quote: string; why: string; label: string | null; labelTray: string | null };
type Miss = { claimId: string; name: string; text: string };
const acc = Object.fromEntries(
  METHODS.map((m) => [m, { found: 0, rows: 0, correctRows: 0, cannotTellListed: 0, badQuotes: 0, quotes: 0, inputTokens: 0, outputTokens: 0, durationMs: 0, tieBreaks: 0, falseRows: [] as Row[], missed: [] as Miss[] }]),
) as Record<Method, { found: number; rows: number; correctRows: number; cannotTellListed: number; badQuotes: number; quotes: number; inputTokens: number; outputTokens: number; durationMs: number; tieBreaks: number; falseRows: Row[]; missed: Miss[] }>;
const paired = { both: 0, onlyNoletter: 0, onlyPlain: 0, neither: 0 };
const claimsOut = [];
let n = 0;

for (const l of heldout) {
  const claim = seedClaims.find((c) => c.id === l.claimId)!;
  const text = new Map(claim.entries.map((e) => [e.id, e.text]));
  const want = l.items.filter((i) => i.tray === "needs_letter");
  n += want.length;
  const nl = read<RunResult>("noletter", l.claimId);
  const pl = read<PlainRun>("plain", l.claimId);
  if (!nl || !pl) throw new Error(`${l.claimId}: a result file is missing`);
  const lists: Record<Method, { found: Found[]; quote: string[]; bad: number; quotes: number }> = {
    noletter: {
      found: nl.items.filter((i) => i.tray === "needs_letter").map((i) => ({ name: i.name, entryIds: [...i.events.map((e) => e.entryId), ...i.letterLinks.map((x) => x.entryId)] })),
      quote: nl.items.filter((i) => i.tray === "needs_letter").map((i) => (i.events.find((e) => e.kind !== "request") ?? i.events[0])?.quote ?? ""),
      bad: nl.items.flatMap((i) => i.events).filter((e) => !text.get(e.entryId)?.includes(e.quote)).length,
      quotes: nl.items.flatMap((i) => i.events).length,
    },
    plain: {
      found: pl.items.map((i) => ({ name: i.name, entryIds: [...i.entryIds, i.quoteEntryId] })),
      quote: pl.items.map((i) => i.quote),
      bad: pl.items.filter((i) => !text.get(i.quoteEntryId)?.includes(i.quote)).length,
      quotes: pl.items.length,
    },
  };
  const got = {} as Record<Method, Set<string>>;
  const per = {} as Record<Method, { found: number; rows: number; correctRows: number }>;
  for (const m of METHODS) {
    const s = score(lists[m].found, l.items);
    got[m] = new Set(s.foundLabels);
    const a = acc[m];
    const correct = s.rows.filter((r) => r.verdict === "correct").length;
    per[m] = { found: s.foundLabels.length, rows: s.rows.length, correctRows: correct };
    a.found += s.foundLabels.length;
    a.rows += s.rows.length;
    a.correctRows += correct;
    a.tieBreaks += s.tieBreaks;
    a.badQuotes += lists[m].bad;
    a.quotes += lists[m].quotes;
    for (const r of s.rows) {
      if (r.verdict === "correct") continue;
      const lab = l.items.find((i) => i.id === r.label);
      if (lab?.tray === "cannot_tell") a.cannotTellListed++;
      a.falseRows.push({ claimId: l.claimId, name: lists[m].found[r.found].name, quote: cut(lists[m].quote[r.found]), why: r.why!, label: lab?.name ?? null, labelTray: lab?.tray ?? null });
    }
    for (const id of s.missedLabels) {
      const lab = l.items.find((i) => i.id === id)!;
      a.missed.push({ claimId: l.claimId, name: lab.name, text: cut(text.get(lab.entryIds[lab.entryIds.length - 1]) ?? "") });
    }
  }
  const stats = nl.stats;
  acc.noletter.inputTokens += stats.inputTokens ?? 0;
  acc.noletter.outputTokens += stats.outputTokens ?? 0;
  acc.noletter.durationMs += stats.durationMs;
  acc.plain.inputTokens += pl.inputTokens ?? 0;
  acc.plain.outputTokens += pl.outputTokens ?? 0;
  acc.plain.durationMs += pl.durationMs;
  for (const w of want) {
    const a = got.noletter.has(w.id);
    const b = got.plain.has(w.id);
    paired[a && b ? "both" : a ? "onlyNoletter" : b ? "onlyPlain" : "neither"]++;
  }
  claimsOut.push({ claimId: l.claimId, title: claim.title, entries: claim.entries.length, labels: want.length, noletter: per.noletter, plain: per.plain });
}

const methods = Object.fromEntries(
  METHODS.map((m) => {
    const a = acc[m];
    return [
      m,
      {
        found: a.found,
        n,
        range: wilson(a.found, n),
        rows: a.rows,
        falseRowCount: a.rows - a.correctRows,
        correctShare: a.rows ? a.correctRows / a.rows : null,
        cannotTellListed: a.cannotTellListed,
        badQuotes: a.badQuotes,
        quotes: a.quotes,
        inputTokens: a.inputTokens,
        outputTokens: a.outputTokens,
        costUsd: Math.round((a.inputTokens * PRICE_IN + a.outputTokens * PRICE_OUT) * 100) / 100,
        seconds: Math.round(a.durationMs / 1000),
        tieBreaks: a.tieBreaks,
        missed: a.missed,
        falseRows: a.falseRows,
      },
    ];
  }),
);
const summary = { model: read<RunResult>("noletter", heldout[0].claimId)!.model, n, claims: claimsOut, methods, paired: { ...paired, p: mcnemar(paired.onlyNoletter, paired.onlyPlain) } };
writeFileSync(new URL("../src/features/tests/summary.json", import.meta.url), JSON.stringify(summary, null, 2) + "\n");

const saved = ["C-0412", "C-0388", ...heldout.map((l) => l.claimId)].map((id) => read<RunResult>("noletter", id)).filter((r): r is RunResult => r !== null)
  // The app shows the runs with today's tray rules. The score above keeps the rules of the test run.
  .map((r) => resort(r, seedClaims.find((c) => c.id === r.claimId)!));
writeFileSync(new URL("../src/runs/saved.json", import.meta.url), JSON.stringify(saved, null, 2) + "\n");
console.log(JSON.stringify({ n, noletter: [acc.noletter.found, acc.noletter.rows], plain: [acc.plain.found, acc.plain.rows], paired: summary.paired, saved: saved.length }));
