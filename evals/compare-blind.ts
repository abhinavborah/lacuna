// Compares a blind labeller's labels.json with the key of a set. Prints matches, missing and extra items, and differences.
// Run: SET=fresh3 BLIND=<labels.json> node --import ./evals/register.mjs evals/compare-blind.ts
import { readFileSync } from "node:fs";
type Blind = Record<string, { needs_letter: { name: string; entryIds: string[]; reason: string | null; amount: number | null; sure: boolean; comment?: string }[]; other: { name: string; entryIds: string[]; why: string }[] }>;
const SET = process.env.SET ?? "fresh3";
const blind = JSON.parse(readFileSync(process.env.BLIND!, "utf8")) as Blind;
const mod = await import(`./${SET}/index.ts`);
let keyN = 0, matched = 0, extra = 0;
const lines: string[] = [];
for (const label of mod.labels as { claimId: string; items: { id: string; name: string; tray: string; entryIds: string[] }[] }[]) {
  const b = blind[label.claimId];
  if (!b) { lines.push(`NO BLIND ${label.claimId}`); continue; }
  const key = mod.letterKey[label.claimId] as Record<string, { reason: string | null; amounts: (number | null)[] }>;
  const used = new Set<number>();
  for (const it of label.items.filter((i) => i.tray === "needs_letter")) {
    keyN++;
    const ids = new Set(it.entryIds);
    // The blind item with the most shared entries is the match.
    let best = -1, bestN = 0;
    b.needs_letter.forEach((x, i) => { const n = x.entryIds.filter((e) => ids.has(e)).length; if (n > bestN) { best = i; bestN = n; } });
    if (best < 0) {
      const o = b.other.find((x) => x.entryIds.some((e) => ids.has(e)));
      lines.push(`MISSING ${label.claimId} ${it.id} (${it.name})${o ? ` blind said other: ${o.name}: ${o.why}` : " blind has no item"}`);
      continue;
    }
    matched++; used.add(best);
    const x = b.needs_letter[best];
    if (!x.sure) lines.push(`UNSURE ${label.claimId} ${it.id}: ${x.comment ?? ""}`);
    const k = key[it.id];
    if (k && (k.reason === null) !== (x.reason === null)) lines.push(`REASON ${label.claimId} ${it.id} key=${k.reason} || blind=${x.reason}`);
    if (k && x.amount != null && !k.amounts.includes(x.amount)) lines.push(`AMOUNT ${label.claimId} ${it.id} key=${JSON.stringify(k.amounts)} blind=${x.amount}`);
  }
  b.needs_letter.forEach((x, i) => { if (!used.has(i)) { extra++; lines.push(`EXTRA ${label.claimId} blind needs_letter: ${x.name} ${x.entryIds.join(",")} ${x.comment ?? ""}`); } });
}
console.log(`key needs_letter ${keyN}, matched ${matched}, extra blind ${extra}`);
for (const l of lines) console.log(l);
