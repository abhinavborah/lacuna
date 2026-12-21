import { describe, expect, it } from "vitest";
import { letterTests, sum } from "./letter-tests";
import { letterHeadline } from "./letter-test";

describe("letter tests", () => {
  const [first] = letterTests();
  it("reads the 12 claim test from the data file", () => {
    expect(first.id).toBe("letters-fresh");
    expect(first.title).toContain("12 new synthetic claims");
    expect(sum(first.data.plain.ready)).toBe(345);
    expect(sum(first.data.lacuna.ready)).toBe(316);
  });
  it("says who did better and the p value", () => {
    const h = letterHeadline(first);
    expect(h).toContain("345 letters ready");
    expect(h).toContain("p = 0.033");
    expect(h).toContain("plain prompt did better");
  });
});
