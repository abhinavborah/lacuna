import { describe, expect, it } from "vitest";
import type { LabelItem } from "@/data/build";
import { mcnemar, score, wilson } from "./score";

const L = (id: string, tray: LabelItem["tray"], entryIds: string[], aliases: string[] = []): LabelItem => ({ id, name: id.replace("-", " "), aliases, tray, entryIds, note: "" });
const labels = [L("meals", "needs_letter", ["E1", "E2"], ["food"]), L("hotel", "closed", ["E5"]), L("sofa", "needs_letter", ["E9", "E10"])];

describe("score", () => {
  it("counts a shared entry id", () => {
    const r = score([{ name: "x", entryIds: ["E2"] }], labels);
    expect(r.foundLabels).toEqual(["meals"]);
    expect(r.missedLabels).toEqual(["sofa"]);
  });
  it("counts a name or an alias", () => {
    expect(score([{ name: "Food!", entryIds: [] }], labels).foundLabels).toEqual(["meals"]);
    expect(score([{ name: "Sofa", entryIds: [] }], labels).foundLabels).toEqual(["sofa"]);
  });
  it("marks a trap, an unknown item and a double as false rows", () => {
    const r = score(
      [
        { name: "hotel", entryIds: ["E5"] },
        { name: "boat", entryIds: ["E99"] },
        { name: "meals", entryIds: ["E1"] },
        { name: "meals again", entryIds: ["E2"] },
      ],
      labels,
    );
    expect(r.rows.map((x) => x.why ?? x.verdict)).toEqual(["trap", "none", "correct", "double"]);
  });
  it("lets one row take one label only", () => {
    const r = score([{ name: "both", entryIds: ["E1", "E9"] }], labels);
    expect(r.foundLabels).toHaveLength(1);
  });
  it("splits a tie in favour of needs_letter and counts it", () => {
    const ls = [L("a", "letter_sent", ["E7"]), L("b", "needs_letter", ["E7"])];
    const r = score([{ name: "x", entryIds: ["E7"] }], ls);
    expect(r.rows[0]).toMatchObject({ verdict: "correct", label: "b" });
    expect(r.tieBreaks).toBe(1);
  });
  it("lets a name beat a shared id", () => {
    const ls = [L("a", "letter_sent", ["E7"]), L("b", "needs_letter", ["E7"])];
    expect(score([{ name: "a", entryIds: ["E7"] }], ls).rows[0]).toMatchObject({ verdict: "false", why: "trap" });
  });
  it("gives each row its best free label", () => {
    const ls = [L("a", "needs_letter", ["E1", "E2"]), L("b", "needs_letter", ["E2"])];
    const r = score([{ name: "x", entryIds: ["E1", "E2"] }, { name: "y", entryIds: ["E2"] }], ls);
    expect(r.foundLabels.sort()).toEqual(["a", "b"]);
  });
});

describe("wilson", () => {
  it("matches known values", () => {
    const w = wilson(8, 10);
    expect(w.low).toBeCloseTo(0.4902, 3);
    expect(w.high).toBeCloseTo(0.9433, 3);
  });
  it("stays inside 0 and 1", () => {
    expect(wilson(0, 5).low).toBe(0);
    expect(wilson(5, 5).high).toBe(1);
    expect(wilson(0, 0)).toEqual({ low: 0, high: 1 });
  });
});

describe("mcnemar", () => {
  it("gives 1 with no difference", () => expect(mcnemar(0, 0)).toBe(1));
  it("matches exact values", () => {
    expect(mcnemar(5, 0)).toBeCloseTo(0.0625, 6);
    expect(mcnemar(3, 3)).toBe(1);
    expect(mcnemar(10, 2)).toBeCloseTo((2 * (1 + 12 + 66)) / 4096, 8);
  });
});
