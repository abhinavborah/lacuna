import { expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

it("quotes commas, quotes and line breaks", () => {
  expect(csvCell("a,b")).toBe('"a,b"');
  expect(csvCell('say "no"')).toBe('"say ""no"""');
  expect(csvCell("one\ntwo")).toBe('"one\ntwo"');
  expect(csvCell("plain")).toBe("plain");
});

it("guards cells that start with = + - @", () => {
  for (const c of ["=SUM(A1)", "+1", "-1", "@cmd", "\tx"]) expect(csvCell(c).startsWith("'")).toBe(true);
  expect(csvCell("=1,2")).toBe(`"'=1,2"`);
});

it("joins rows with CRLF", () => {
  expect(toCsv([["a", "b"], ["c", ""]])).toBe("a,b\r\nc,\r\n");
});
