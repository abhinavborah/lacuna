import type { ClaimRecord } from "@/db/queries";

export type SideClaim = { id: string; title: string; /** Null when nobody has read the claim yet. */ needsLetter: number | null };
export type SideSummary = {
  needsLetter: number;
  decisions: number;
  claims: SideClaim[];
  /** The newest run over all claims. Null when no claim was read. */
  lastRun: { model: string; mode: "cli" | "api" | "example"; at: string } | null;
};

/** Same counts as the worklist: only items in the "needs_letter" tray, decisions applied. */
export function summarizeSide(records: ClaimRecord[]): SideSummary {
  const claims = records.map((c) => ({
    id: c.file.id,
    title: c.file.title,
    needsLetter: c.run ? c.items.filter((i) => i.tray === "needs_letter").length : null,
  }));
  const newest = records.flatMap((c) => (c.run ? [c.run] : [])).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0];
  return {
    needsLetter: claims.reduce((n, c) => n + (c.needsLetter ?? 0), 0),
    decisions: records.reduce((n, c) => n + c.decisions.length, 0),
    claims,
    lastRun: newest ? { model: newest.model, mode: newest.mode, at: newest.finishedAt } : null,
  };
}
