import type { LabelItem } from "@/data/build";

/** One item that a method lists as a refusal with no letter. */
export type Found = { name: string; entryIds: string[] };
export type Row = {
  found: number;
  verdict: "correct" | "false";
  /** The label that the row took. Null when it matched none. */
  label: string | null;
  /** Why a row is false: it matched a trap label, no label, or a label that another row already took. */
  why?: "trap" | "none" | "double";
};
export type Scored = { rows: Row[]; foundLabels: string[]; missedLabels: string[]; tieBreaks: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * A row can take one label. Pairs are ranked by name match (a name or alias that is equal) and then by shared entry ids.
 * On a tie the label with the tray needs_letter wins. That favours the method, and tieBreaks counts how often it happened.
 * Labels with the tray needs_letter are the ones that a method must find. All other labels are traps.
 */
export function score(found: Found[], labels: LabelItem[]): Scored {
  const pairs: { f: number; l: number; s: number }[] = [];
  found.forEach((f, fi) => {
    const ids = new Set(f.entryIds);
    labels.forEach((l, li) => {
      const named = [l.name, l.id, ...l.aliases].some((n) => norm(n) === norm(f.name));
      const shared = l.entryIds.filter((id) => ids.has(id)).length;
      if (named || shared) pairs.push({ f: fi, l: li, s: (named ? 100 : 0) + shared });
    });
  });
  const need = (l: number) => (labels[l].tray === "needs_letter" ? 0 : 1);
  pairs.sort((a, b) => b.s - a.s || need(a.l) - need(b.l) || a.l - b.l || a.f - b.f);
  const takenL = new Set<number>();
  const row = new Map<number, Row>();
  let tieBreaks = 0;
  for (const p of pairs) {
    if (row.has(p.f) || takenL.has(p.l)) continue;
    takenL.add(p.l);
    const l = labels[p.l];
    const rival = pairs.some((q) => q.f === p.f && q.l !== p.l && q.s === p.s && !takenL.has(q.l) && need(q.l) !== need(p.l));
    if (rival) tieBreaks++;
    row.set(p.f, l.tray === "needs_letter" ? { found: p.f, verdict: "correct", label: l.id } : { found: p.f, verdict: "false", label: l.id, why: "trap" });
  }
  const rows = found.map((_, fi) => row.get(fi) ?? { found: fi, verdict: "false" as const, label: null, why: pairs.some((p) => p.f === fi) ? ("double" as const) : ("none" as const) });
  const foundLabels = rows.filter((r) => r.verdict === "correct").map((r) => r.label!);
  const missedLabels = labels.filter((l) => l.tray === "needs_letter" && !foundLabels.includes(l.id)).map((l) => l.id);
  return { rows, foundLabels, missedLabels, tieBreaks };
}

/** Wilson 95% range for x of n. */
export function wilson(x: number, n: number, z = 1.96): { low: number; high: number } {
  if (n === 0) return { low: 0, high: 1 };
  const p = x / n;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return { low: Math.max(0, (c - m) / d), high: Math.min(1, (c + m) / d) };
}

/** Exact two sided McNemar p value from the two counts that differ. */
export function mcnemar(onlyA: number, onlyB: number): number {
  const n = onlyA + onlyB;
  if (n === 0) return 1;
  const k = Math.min(onlyA, onlyB);
  let tail = 0;
  let c = 1; // C(n, 0)
  for (let i = 0; i <= k; i++) {
    tail += c;
    c = (c * (n - i)) / (i + 1);
  }
  return Math.min(1, (2 * tail) / 2 ** n);
}
