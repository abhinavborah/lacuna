import { describe, expect, it } from "vitest";
import { better, chanceAnswer, chanceWords, headline, pValue, range } from "./format";

const r = { low: 0.5, high: 0.9 };
describe("format", () => {
  it("writes a range and a p value", () => {
    expect(range(r)).toBe("50% to 90%");
    expect(pValue(0.0004)).toBe("below 0.001");
    expect(pValue(0.0386)).toBe("0.039");
  });
  it("says first when the one-call prompt is as good or better", () => {
    expect(headline({ found: 30, n: 44, range: r }, { found: 33, n: 44, range: r }, 0.5)).toContain("The one-call prompt found more than Lacuna.");
    expect(headline({ found: 30, n: 44, range: r }, { found: 30, n: 44, range: r }, 1)).toContain("as many as");
  });
  it("uses the p value only when Lacuna is ahead", () => {
    expect(headline({ found: 40, n: 44, range: r }, { found: 30, n: 44, range: r }, 0.01)).toContain("larger than chance");
    expect(headline({ found: 32, n: 44, range: r }, { found: 30, n: 44, range: r }, 0.6)).toContain("chance could explain");
  });
});

describe("plain words", () => {
  it("states the p value as a count out of 100", () => {
    expect(chanceWords(0.033)).toContain("about 3 of 100");
    expect(chanceWords(0.0004)).toContain("fewer than 1 of 100");
  });
  it("marks the better side, none on a tie", () => {
    expect(better(3, 5)).toEqual([false, true]);
    expect(better(3, 5, false)).toEqual([true, false]);
    expect(better(4, 4)).toEqual([false, false]);
  });
});

describe("chanceAnswer", () => {
  it("says yes at or above 0.05 and unlikely below it", () => {
    expect(chanceAnswer(0.7)).toBe("Yes, 70 in 100");
    expect(chanceAnswer(0.033)).toBe("Unlikely, 3 in 100");
    expect(chanceAnswer(0.0004)).toBe("Unlikely, under 1 in 100");
  });
});
