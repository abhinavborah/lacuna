import { describe, expect, it } from "vitest";
import { letterTests, sum } from "./letter-tests";
import { letterHeadline } from "./letter-test";

describe("letter tests", () => {
  const tests = letterTests();
  const set1 = tests.find((t) => t.id === "letters-fresh")!;
  const set2 = tests.find((t) => t.id === "letters-fresh2")!;
  it("shows the newest test first", () => expect(tests[0].id).toBe("letters-fresh3"));
  it("names the plain prompt ahead on set 3", () => {
    const set3 = tests.find((t) => t.id === "letters-fresh3")!;
    expect(set3.label).toBe("Set 3 (newest)");
    expect(letterHeadline(set3)).toContain("The plain prompt gave more ready letters: Lacuna 271, plain prompt 319");
  });
  it("reads the first 12 claim test from the data file", () => {
    expect(set1.title).toContain("12 new synthetic claims");
    expect(set1.label).toBe("Set 1");
    expect(set2.label).toBe("Set 2");
    expect(sum(set1.data.plain.ready)).toBe(345);
    expect(sum(set1.data.lacuna.ready)).toBe(316);
  });
  it("names a winner when the gap is unlikely to be chance", () => {
    const h = letterHeadline(set1);
    expect(h).toContain("The plain prompt gave more ready letters");
    expect(h).toContain("Lacuna 316, plain prompt 345");
    expect(h).toContain("unlikely to be chance");
  });
  it("names no winner when the gap could be chance", () => {
    const h = letterHeadline(set2);
    expect(h).toContain("No clear winner");
    expect(h).toContain("Lacuna 290, plain prompt 281");
    expect(h).not.toContain("gave more");
  });
});
