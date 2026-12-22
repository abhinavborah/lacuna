import { describe, expect, it } from "vitest";
import { pick, toursFor } from "./steps";

describe("tour steps", () => {
  it("has its own steps per page", () => {
    expect(toursFor("/worklist")[1].on).toBe("[data-tour=rows]");
    expect(toursFor("/claims/C-0502")[2].on).toBe("[data-tour=trail]");
    expect(toursFor("/record").length).toBeGreaterThan(1);
    expect(toursFor("/import").map((s) => s.on)).toEqual(["[data-tour=sample]", "[data-tour=preview]", "[data-tour=add-claim]"]);
    expect(toursFor("/tests")).toHaveLength(4);
    expect(toursFor("/nowhere")).toHaveLength(1);
  });
  it("drops steps whose target is missing and keeps centred steps", () => {
    const got = pick(toursFor("/tests"), () => false);
    expect(got).toHaveLength(1);
    expect(got[0].on).toBeUndefined();
  });
  it("falls back to one centred step when every target is missing", () => {
    const got = pick(toursFor("/worklist"), () => false);
    expect(got).toHaveLength(1);
    expect(got[0].on).toBeUndefined();
  });
  it("keeps steps whose target exists", () => {
    const got = pick(toursFor("/worklist"), (s) => s !== "[data-tour=trays]");
    expect(got.map((s) => s.on)).not.toContain("[data-tour=trays]");
    expect(got).toHaveLength(3);
  });
});
