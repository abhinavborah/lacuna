import { describe, expect, it } from "vitest";
import { savedRuns } from "@/runs";
import { landingFacts } from "./facts";

describe("landingFacts", () => {
  it("counts refusals and reads the last run date from the runs", () => {
    const f = landingFacts(savedRuns, 12, 8);
    // The four example decisions that move an item out of "Needs a letter" are counted too.
    expect(f.refusals).toBe(savedRuns.flatMap((r) => r.items).filter((i) => i.tray === "needs_letter").length - 4);
    expect(f.read).toBe(savedRuns.length);
    expect(f.lastRun).toMatch(/^\d{1,2} \w{3} \d{4}$/);
    expect(f.model).toBe(savedRuns[0].model);
  });
  it("is empty-safe", () => {
    expect(landingFacts([], 12, 0)).toMatchObject({ refusals: 0, read: 0, lastRun: "", model: "" });
  });
});
