import { describe, expect, it } from "vitest";
import type { ClaimFile, Entry } from "@/contract";
import { exampleClaim } from "@/data/example";
import { createMasker, findContact } from "./mask";
import { mergeSame } from "./pipeline";
import { sortItems, statedAmount, type VerifiedEvent, type VerifiedLink } from "./sort";

// Each case here put a refusal in a quiet tray, or lost it, before the review of 21 Dec 2026.
const entries: Entry[] = [
  { id: "E1", date: "2027-01-02", kind: "email", author: "policyholder", text: "Please pay $2,100 for the fence." },
  { id: "E2", date: "2027-01-05", kind: "call", author: "adjuster", text: "Told PH no on the shed and the fence." },
  { id: "E3", date: "2027-01-06", kind: "payment", author: "system", text: "Fence.", amount: 100 },
  { id: "E4", date: "2027-01-03", kind: "letter", author: "adjuster", letterId: "L1", text: "We are still looking at the fence." },
  { id: "E5", date: "2027-01-02", kind: "email", author: "policyholder", text: "Please pay for the fence." },
  { id: "E6", date: "2027-01-03", kind: "note", author: "policyholder", text: "Never mind." },
  { id: "E7", date: "2027-02-01", kind: "note", author: "adjuster", text: "Payments stop now." },
];
const claim: ClaimFile = { ...exampleClaim, runDate: "2027-03-01", entries };
const ev = (kind: VerifiedEvent["kind"], entryId: string, item = "Fence"): VerifiedEvent => ({ kind, entryId, item, quote: "q", reason: null, date: entries.find((e) => e.id === entryId)!.date });
const tray = (events: VerifiedEvent[], links: VerifiedLink[] = []) => sortItems(claim, [{ name: "Fence", events, links }])[0].tray;

describe("a refusal never goes quiet", () => {
  it("small payment after a refusal, amount only in the text", () => expect(tray([ev("request", "E1"), ev("refusal", "E2"), ev("payment", "E3")])).toBe("needs_letter"));
  it("payment after a refusal, amount asked not known", () => expect(tray([ev("request", "E5"), ev("refusal", "E2"), ev("payment", "E3")])).toBe("cannot_tell"));
  it("letter older than the refusal", () => expect(tray([ev("request", "E1"), ev("refusal", "E2")], [{ letterId: "L1", entryId: "E4", quote: "q", reason: "still looking" }])).toBe("cannot_tell"));
  it("stop after a withdrawal", () => expect(tray([ev("withdrawal", "E6"), ev("stop", "E7")])).toBe("cannot_tell"));
  it("one quote that refuses two things", () => {
    const [fence, shed, roof] = ["Fence", "Garden shed", "Shed"].map((n) => ev("refusal", "E2", n));
    expect(mergeSame([], [fence, shed])).toHaveLength(2);
    expect(mergeSame([fence, shed], [roof])).toEqual([fence, shed]);
    expect(mergeSame([fence], [roof])).toHaveLength(2);
  });
});

it("reads one stated amount, not a rate and not one of two", () => {
  expect(statedAmount("Please add it, $2,100.")).toBe(2100);
  expect(statedAmount("About $60 a day.")).toBeUndefined();
  expect(statedAmount("$60/day")).toBeUndefined();
  expect(statedAmount("$100 and $200")).toBeUndefined();
});

it.each(["PH SSN 123-45-6789", "Call me at 555-0142", "Maria Lopez called about the hotel.", "Sent to 12 Oak Circle", "PO Box 1182, Paradise"])("hides %s", (t) => {
  const masked = createMasker().mask(t);
  expect(masked).toMatch(/\[[A-Z]+_1\]/);
  expect(findContact(masked)).toBeNull();
});
