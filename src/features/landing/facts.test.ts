import { describe, expect, it } from "vitest";
import { savedRuns } from "@/runs";
import { landingFacts } from "./facts";

describe("landingFacts", () => {
  it("counts refusals from the runs", () => {
    const f = landingFacts(savedRuns, 12, 8);
    // The four example decisions that move an item out of "Needs a letter" are counted too.
    expect(f.refusals).toBe(savedRuns.flatMap((r) => r.items).filter((i) => i.tray === "needs_letter").length - 4);
    expect(f.read).toBe(savedRuns.length);
  });
  it("is empty-safe", () => {
    expect(landingFacts([], 12, 0)).toMatchObject({ refusals: 0, read: 0, longest: 0 });
  });
});
