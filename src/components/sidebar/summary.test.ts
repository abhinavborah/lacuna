import { describe, expect, it } from "vitest";
import type { ClaimRecord } from "@/db/queries";
import { summarizeSide } from "./summary";

const item = (tray: string) => ({ tray }) as never;
const rec = (id: string, items: string[] | null, decisions = 0, at = "2026-05-01T00:00:00Z"): ClaimRecord =>
  ({
    file: { id, title: `T ${id}` },
    run: items ? { model: `m-${id}`, mode: "api", finishedAt: at } : null,
    decisions: Array.from({ length: decisions }, () => ({})),
    items: (items ?? []).map(item),
  }) as never;

describe("summarizeSide", () => {
  it("counts only needs_letter items and marks unread claims with null", () => {
    const s = summarizeSide([rec("A", ["needs_letter", "closed", "needs_letter"], 2), rec("B", null), rec("C", ["letter_sent"], 1)]);
    expect(s.needsLetter).toBe(2);
    expect(s.decisions).toBe(3);
    expect(s.claims.map((c) => c.needsLetter)).toEqual([2, null, 0]);
  });
  it("takes the newest run", () => {
    const s = summarizeSide([rec("A", [], 0, "2026-05-01T00:00:00Z"), rec("B", [], 0, "2026-06-01T00:00:00Z")]);
    expect(s.lastRun?.model).toBe("m-B");
    expect(summarizeSide([rec("A", null)]).lastRun).toBeNull();
  });
});
