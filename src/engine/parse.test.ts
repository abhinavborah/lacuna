import { describe, expect, it } from "vitest";
import { parseEntries } from "./parse";

describe("parseEntries", () => {
  it("reads lines, keeps pipes in the text, finds amounts and numbers letters", () => {
    const { entries, problems } = parseEntries(
      [
        "2027-01-14 | call | adjuster | First call. Home | standing.",
        "",
        "2027-02-01 | invoice | vendor | Cleaning invoice $2,300.50.",
        "2027-02-02 | payment | system | Paid $1,700.",
        "2027-02-03 | note | adjuster | Cost was $5, no amount kept.",
        "2027-02-04 | letter | adjuster | We are unable to pay.",
        "2027-02-05 | letter | adjuster | Second letter.",
      ].join("\n"),
    );
    expect(problems).toEqual([]);
    expect(entries.map((e) => e.id)).toEqual(["E1", "E3", "E4", "E5", "E6", "E7"]);
    expect(entries[0].text).toBe("First call. Home | standing.");
    expect(entries.map((e) => e.amount)).toEqual([undefined, 2300.5, 1700, undefined, undefined, undefined]);
    expect(entries.flatMap((e) => (e.letterId ? [e.letterId] : []))).toEqual(["L1", "L2"]);
  });
  it("reports each bad line with its number", () => {
    const { problems } = parseEntries(
      ["2027-01-14 | call | adjuster | ok", "no pipes here", "14 Jan 2027 | call | adjuster | x", "2027-02-30 | call | adjuster | x", "2027-13-01 | call | adjuster | x", "2027-01-14 | sms | adjuster | x", "2027-01-14 | call | boss | x", "2027-01-14 | call | adjuster | "].join("\n"),
    );
    expect(problems.map((p) => p.line)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(problems[4].message).toContain("not a kind");
    expect(problems[5].message).toContain("not an author");
    expect(problems[6].message).toBe("The text is empty.");
  });
  it("accepts 300 lines and refuses the 301st", () => {
    const line = "2027-01-14 | note | adjuster | x";
    expect(parseEntries(Array(300).fill(line).join("\n")).problems).toEqual([]);
    expect(parseEntries(Array(301).fill(line).join("\n")).problems).toEqual([{ line: 301, message: "Too many lines. The limit is 300." }]);
  });
  it("refuses text over 200,000 characters", () => {
    expect(parseEntries("x".repeat(200_001)).problems[0].message).toContain("too long");
  });
  it("refuses empty text", () => {
    expect(parseEntries("  \n ").problems).toHaveLength(1);
  });
});
