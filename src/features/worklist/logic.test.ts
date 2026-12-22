import { describe, expect, it } from "vitest";
import type { ClaimRecord } from "@/db/queries";
import type { Item } from "@/contract";
import { PAGE_SIZE, csvCell, filterRows, pageSizeFor, readPageSize, rowsOf, sortRows, sortRowsBy, summarize, toCsv, trayCounts, type Row } from "./logic";
import { SAMPLE, checkLines } from "./entries";

const item = (id: string, over: Partial<Item> = {}): Item => ({
  id, name: id, tray: "needs_letter", whatHappened: "Refused by phone", events: [], letterLinks: [],
  amountAsked: null, amountPaid: null, amountOpen: 100, days: 10, flags: [], repeatCount: 1, reason: null, ...over,
});
const claim = (id: string, status: "open" | "paid" | "closed", items: Item[] | null, state = "CA"): ClaimRecord => ({
  file: { id, title: `Title ${id}`, state, status, lossDate: "2027-01-01", noticeDate: "2027-01-02", runDate: "2027-03-01", policy: { form: "f", provisions: [] }, entries: [] } as unknown as ClaimRecord["file"],
  source: "seed", run: items ? ({} as ClaimRecord["run"]) : null, decisions: [], items: items ?? [],
});

const claims = [
  claim("A-1", "paid", [item("meals", { days: 30 }), item("hotel", { days: 5, events: [{ kind: "stop", entryId: "E1", date: "2027-01-01", quote: "q" }] }), item("done", { tray: "letter_sent" })]),
  claim("B-2", "open", [item("mattress", { days: 50 })], "OH"),
  claim("C-3", "closed", [item("x", { tray: "closed" })]),
  claim("D-4", "paid", null),
];

describe("summarize", () => {
  it("counts only read claims and says how many are unread", () => {
    expect(summarize(claims)).toEqual({ refusals: 3, claimsWithRefusal: 2, paidWithRefusal: 1, read: 3, total: 4, unread: 1 });
  });
});

describe("trays", () => {
  it("counts items per tray", () => {
    const c = trayCounts(claims);
    expect([c.needs_letter, c.letter_sent, c.closed]).toEqual([3, 1, 1]);
  });
});

describe("sortRowsBy", () => {
  const claim = { id: "C-1" } as Row["claim"];
  const rows: Row[] = [
    { claim, item: item("b", { days: 3, amountOpen: null }) },
    { claim, item: item("a", { days: null, amountOpen: 50 }) },
    { claim, item: item("c", { days: 9, amountOpen: 700 }) },
  ];
  const ids = (sort?: string) => sortRowsBy(rows, sort).map((r) => r.item.id).join("");
  it("sorts each column both ways and keeps empty values last", () => {
    expect([ids("item"), ids("-item")]).toEqual(["abc", "cba"]);
    expect([ids("days"), ids("-days")]).toEqual(["bca", "cba"]);
    expect([ids("amount"), ids("-amount")]).toEqual(["acb", "cab"]);
  });
  it("uses the default order for no value or an unknown one", () => {
    for (const s of [undefined, "", "-", "toString", "price"]) expect(ids(s)).toBe("cba");
  });
});

describe("sortRows", () => {
  it("puts stops first, then most days", () => {
    expect(sortRows(rowsOf(claims, "needs_letter")).map((r) => r.item.id)).toEqual(["hotel", "mattress", "meals"]);
  });
  it("puts items with no days last", () => {
    const rows = rowsOf([claim("E-5", "open", [item("a", { days: null }), item("b", { days: 1 })])], "needs_letter");
    expect(sortRows(rows).map((r) => r.item.id)).toEqual(["b", "a"]);
  });
});

describe("filterRows", () => {
  const rows = rowsOf(claims, "needs_letter");
  it("filters by status and state", () => {
    expect(filterRows(rows, { q: "", status: "paid", state: "" })).toHaveLength(2);
    expect(filterRows(rows, { q: "", status: "", state: "OH" })).toHaveLength(1);
  });
  it("searches item, claim id and title without case", () => {
    expect(filterRows(rows, { q: "MEAL", status: "", state: "" })).toHaveLength(1);
    expect(filterRows(rows, { q: "title b-2", status: "", state: "" })).toHaveLength(1);
  });
});

describe("csv", () => {
  it("quotes fields and doubles quotes", () => {
    expect(csvCell('say "hi", ok\nnow')).toBe('"say ""hi"", ok\nnow"');
  });
  it("guards formula cells", () => {
    for (const s of ["=1+1", "+1", "-1", "@SUM(A1)"]) expect(csvCell(s)).toBe(`"'${s}"`);
  });
  it("writes a header and one line per row", () => {
    const out = toCsv(rowsOf(claims, "needs_letter")).split("\r\n");
    expect(out).toHaveLength(4);
    expect(out[0]).toContain('"Claim status"');
  });
});

describe("checkLines", () => {
  it("accepts the sample with one refusal and about 12 lines", () => {
    const r = checkLines(SAMPLE.lines);
    expect(r.problems).toEqual([]);
    expect(r.count).toBe(12);
  });
  it("marks bad lines with their line number and skips blanks", () => {
    const r = checkLines("2027-01-01 | note | adjuster | ok\n\nnot a line\n2027-13-45 | note | adjuster | x\n2027-01-02 | fax | adjuster | x\n2027-01-02 | note | boss | x\n2027-01-02 | note | adjuster | ");
    expect(r.count).toBe(6);
    expect(r.problems.map((p) => p.line)).toEqual([3, 4, 5, 6, 7]);
    expect(r.rows.map((x) => x.line)).toEqual([1, 3, 4, 5, 6, 7]);
    expect(r.rows[0]).toEqual({ line: 1, date: "2027-01-01", kind: "note", author: "adjuster", text: "ok" });
    expect(r.rows[1].problem).toBe("Use four parts: date | kind | author | text");
  });
  it("keeps a pipe inside the text", () => {
    expect(checkLines("2027-01-01 | note | adjuster | a | b").problems).toEqual([]);
  });
});

describe("page size", () => {
  it("keeps 6 on phones and short windows, and fills tall windows", () => {
    expect(pageSizeFor(390, 2000)).toBe(PAGE_SIZE);
    expect(pageSizeFor(1440, 700)).toBe(PAGE_SIZE);
    expect(pageSizeFor(1920, 1080)).toBe(9);
    expect(pageSizeFor(2560, 1440)).toBe(15);
    expect(pageSizeFor(2560, 5000)).toBe(30);
  });
  it("reads only sane cookie values", () => {
    expect(readPageSize(undefined)).toBe(6);
    expect(readPageSize("12")).toBe(12);
    expect(readPageSize("2")).toBe(6);
    expect(readPageSize("999")).toBe(6);
    expect(readPageSize("9.5")).toBe(6);
  });
});
