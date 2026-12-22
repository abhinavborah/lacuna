// Sorts the saved groups of each Lacuna run again with the current sort code. No model call.
// Run: node --import ./evals/register.mjs evals/replay-groups.ts [dir]   (default evals/letters-fresh2, the runs of set 2)
// "old" is the engine.items saved with the run: the sort code of that run. "new" is sortItems now.
// Per kind it prints how many matched needs_letter items have a non-empty reason, and how many trays changed.
import { readdirSync, readFileSync } from "node:fs";
import type { Item } from "@/contract";
import type { Group } from "@/engine/sort";
import { sortItems } from "@/engine/sort";
import { claims, labels, letterKey } from "./fresh2";
import { matchLetters } from "./letter-score";
import type { LetterRun } from "./letters";

type Saved = LetterRun & { engine?: { groups: Group[]; items: Item[] } };
type Count = { items: number; oldReason: number; newReason: number; filled: number; noKey: number; emptied: number; changed: number; trayChanged: number };
const dir = process.argv[2] ?? "evals/letters-fresh2";
const byKind = new Map<string, Count>();
const count = (k: string) => byKind.get(k) ?? byKind.set(k, { items: 0, oldReason: 0, newReason: 0, filled: 0, noKey: 0, emptied: 0, changed: 0, trayChanged: 0 }).get(k)!;
let runs = 0;
let trays = 0;
let allItems = 0;

for (const f of readdirSync(dir).filter((x) => x.startsWith("lacuna-") && x.endsWith(".json"))) {
  const run = JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as Saved;
  const claim = claims.find((c) => c.id === run.claimId);
  const label = labels.find((l) => l.claimId === run.claimId);
  if (!run.engine || !claim || !label) continue;
  runs++;
  const old = run.engine.items;
  const now = sortItems(claim, run.engine.groups);
  const trayOf = new Map(now.map((i) => [i.id, i.tray]));
  allItems += old.length;
  trays += old.filter((i) => trayOf.get(i.id) !== i.tray).length;

  const at = matchLetters(run, label.items);
  for (const l of label.items.filter((i) => i.tray === "needs_letter")) {
    if (!at.has(l.id)) continue;
    const name = run.items[at.get(l.id)!].name;
    const a = old.find((i) => i.name === name);
    const b = now.find((i) => i.name === name);
    if (!a || !b) continue;
    const c = count(l.note.match(/^\[(\w+)\]/)?.[1] ?? "none");
    const [was, is] = [a.reason?.text ?? "", b.reason?.text ?? ""];
    c.items++;
    if (was) c.oldReason++;
    if (is) c.newReason++;
    if (!was && is) c.filled++;
    // The key says the file gives no reason, so a filled one is invented.
    if (!was && is && letterKey[claim.id]?.[l.id]?.reason === null) c.noKey++;
    if (was && !is) c.emptied++;
    if (was && is && was !== is) c.changed++;
    if (a.tray !== b.tray) c.trayChanged++;
  }
}

console.log(`${runs} runs, ${allItems} engine items, ${trays} trays changed in all`);
console.log("kind | matched needs_letter items | reason old | reason new | filled | filled, key has none | emptied | other text | tray changed");
for (const [k, c] of [...byKind].sort()) console.log(`${k} | ${c.items} | ${c.oldReason} | ${c.newReason} | ${c.filled} | ${c.noKey} | ${c.emptied} | ${c.changed} | ${c.trayChanged}`);
