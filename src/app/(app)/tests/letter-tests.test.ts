import { describe, expect, it } from "vitest";
import { letterTests, sum } from "./letter-tests";
import { letterHeadline } from "./letter-test";

describe("letter tests", () => {
  const tests = letterTests();
  const set1 = tests.find((t) => t.id === "letters-fresh-naive-fair")!;
  const set2 = tests.find((t) => t.id === "letters-fresh2-naive-fair")!;
  const set3 = tests.find((t) => t.id === "letters-fresh3-naive-fair")!;
  it("shows the newest test first", () => expect(tests[0].id).toBe("letters-fresh3-naive-fair"));
  it("labels the three sets", () => {
    expect(set3.label).toBe("Set 3 (newest)");
    expect(set2.label).toBe("Set 2");
    expect(set1.label).toBe("Set 1");
    expect(set1.title).toContain("12 new synthetic claims");
  });
  it("reads Lacuna against the naive prompt from the data files", () => {
    expect([set1, set2, set3].map((t) => sum(t.data.lacuna.ready))).toEqual([316, 302, 271]);
    expect([set1, set2, set3].map((t) => sum(t.data.plain.ready))).toEqual([33, 20, 17]);
  });
  it("names a winner when the gap is unlikely to be chance", () => {
    const h = letterHeadline(set3);
    expect(h).toContain("Lacuna gave more ready letters: Lacuna 271, naive prompt 17");
    expect(h).toContain("unlikely to be chance");
  });
  it("names no winner when the gap could be chance", () => {
    const h = letterHeadline({ ...set2, data: { ...set2.data, paired: { ...set2.data.paired, p: 0.7 } } });
    expect(h).toContain("No clear winner");
    expect(h).not.toContain("gave more");
  });
});
