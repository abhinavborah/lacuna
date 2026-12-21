import { describe, expect, it } from "vitest";
import type { Item, RunEvent } from "@/contract";
import { byTime, entryIdsOf, groupItems, hasLetterGap, matchesQuery, splitQuote } from "./map-model";
import { IDLE, reduceRun, startRun } from "./run-state";
import { readRunStream } from "./stream";

const item = (over: Partial<Item>): Item => ({
  id: "meals", name: "Meals", tray: "needs_letter", whatHappened: "", events: [], letterLinks: [],
  amountAsked: null, amountPaid: null, amountOpen: null, days: null, flags: [], repeatCount: 1, reason: null, ...over,
});

const lines: RunEvent[] = [
  { type: "start", runId: "r1", claimId: "C-1", replay: false },
  { type: "step", step: "pull", status: "done", detail: "12 entries" },
  { type: "found", entryId: "E3", kind: "refusal", quote: "we will not pay" },
];
const ndjson = lines.map((l) => JSON.stringify(l)).join("\n") + "\n";

function readerOf(chunks: string[]) {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((x) => c.enqueue(enc.encode(x)));
      c.close();
    },
  }).getReader();
}

describe("readRunStream", () => {
  it("reads whole lines", async () => {
    const got: RunEvent[] = [];
    await readRunStream(readerOf([ndjson]), (e) => got.push(e));
    expect(got).toEqual(lines);
  });

  it("joins a line split over two chunks, also inside a multi-byte character", async () => {
    const text = ndjson.replace("we will not pay", "we will not pay é");
    const cut = text.indexOf("not pay") + 3;
    const got: RunEvent[] = [];
    await readRunStream(readerOf([text.slice(0, cut), text.slice(cut)]), (e) => got.push(e));
    expect(got).toHaveLength(3);
    expect(got[2]).toMatchObject({ quote: "we will not pay é" });
  });

  it("reads a last line without a newline", async () => {
    const got: RunEvent[] = [];
    await readRunStream(readerOf([ndjson.trimEnd()]), (e) => got.push(e));
    expect(got).toHaveLength(3);
  });

  it("rejects a line that is not an event", async () => {
    await expect(readRunStream(readerOf(['{"type":"nope"}\n']), () => {})).rejects.toThrow("cannot read");
    await expect(readRunStream(readerOf(["not json\n"]), () => {})).rejects.toThrow("not JSON");
  });
});

describe("reduceRun", () => {
  it("collects steps and quotes, then finishes", () => {
    let s = startRun(false);
    for (const e of lines) s = reduceRun(s, e);
    expect(s.steps.pull).toEqual({ status: "done", detail: "12 entries", progress: undefined });
    expect(s.found).toHaveLength(1);
    expect(s.phase).toBe("running");
    s = reduceRun(s, { type: "error", message: "boom" });
    expect(s).toMatchObject({ phase: "error", error: "boom" });
    expect(IDLE.phase).toBe("idle");
  });

  it("marks a replay", () => {
    expect(reduceRun(startRun(true), { type: "start", runId: "r", claimId: "C-1", replay: true }).replay).toBe(true);
  });
});

describe("map model", () => {
  const refused = item({ events: [{ kind: "refusal", entryId: "E3", date: "2026-01-02", quote: "no" }] });

  it("shows a gap for every needs_letter item with no letter", () => {
    const ev = (kind: Item["events"][number]["kind"]) => [{ kind, entryId: "E3", date: "2026-01-02", quote: "q" }];
    expect(hasLetterGap(refused)).toBe(true);
    expect(hasLetterGap(item({ events: ev("stop") }))).toBe(true);
    expect(hasLetterGap(item({ events: ev("part_payment") }))).toBe(true);
    expect(hasLetterGap(item({ events: [] }))).toBe(true);
  });

  it("shows no gap with a letter, or in another tray", () => {
    expect(hasLetterGap({ ...refused, letterLinks: [{ letterId: "L1", entryId: "E9", quote: "q", namesReason: true }] })).toBe(false);
    expect(hasLetterGap({ ...refused, tray: "closed" })).toBe(false);
  });

  it("lists every entry of an item", () => {
    const i = { ...refused, reason: { text: "t", entryId: "E5" }, letterLinks: [{ letterId: "L1", entryId: "E9", quote: "q", namesReason: false }] };
    expect([...entryIdsOf(i)].sort()).toEqual(["E3", "E5", "E9"]);
  });

  it("puts needs_letter first and drops empty trays", () => {
    const g = groupItems([item({ id: "a", tray: "closed" }), item({ id: "b", tray: "needs_letter" }), item({ id: "c", tray: "closed" })]);
    expect(g.map((x) => [x.tray, x.items.map((i) => i.id)])).toEqual([["needs_letter", ["b"]], ["closed", ["a", "c"]]]);
  });

  it("sorts by date, then by entry number", () => {
    const rows = [{ id: "E10", date: "2026-01-02" }, { id: "E2", date: "2026-01-02" }, { id: "E30", date: "2026-01-01" }];
    expect(rows.sort(byTime).map((r) => r.id)).toEqual(["E30", "E2", "E10"]);
  });

  it("searches id, kind, author, date and text", () => {
    const e = { id: "E4", date: "2026-02-03", kind: "call", author: "vendor", text: "Hotel bill" };
    expect(["e4", "CALL", "vendor", "2026-02", "hotel", " "].every((q) => matchesQuery(e, q))).toBe(true);
    expect(matchesQuery(e, "taxi")).toBe(false);
  });

  it("splits text at the quote", () => {
    expect(splitQuote("a we will b", "we will")).toEqual(["a ", "we will", " b"]);
    expect(splitQuote("abc", "x")).toBeNull();
    expect(splitQuote("abc", null)).toBeNull();
  });
});
