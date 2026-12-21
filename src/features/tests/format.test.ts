import { describe, expect, it } from "vitest";
import { headline, pValue, range } from "./format";

const r = { low: 0.5, high: 0.9 };
describe("format", () => {
  it("writes a range and a p value", () => {
    expect(range(r)).toBe("50% to 90%");
    expect(pValue(0.0004)).toBe("below 0.001");
    expect(pValue(0.0386)).toBe("0.039");
  });
  it("says first when the plain prompt is as good or better", () => {
    expect(headline({ found: 30, n: 44, range: r }, { found: 33, n: 44, range: r }, 0.5)).toContain("The plain prompt found more than NoLetter.");
    expect(headline({ found: 30, n: 44, range: r }, { found: 30, n: 44, range: r }, 1)).toContain("as many as");
  });
  it("uses the p value only when NoLetter is ahead", () => {
    expect(headline({ found: 40, n: 44, range: r }, { found: 30, n: 44, range: r }, 0.01)).toContain("larger than chance");
    expect(headline({ found: 32, n: 44, range: r }, { found: 30, n: 44, range: r }, 0.6)).toContain("chance could explain");
  });
});
