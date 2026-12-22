import { describe, expect, it } from "vitest";
import type { ClaimFile, Entry } from "@/contract";
import { exampleClaim } from "@/data/example";
import { sortItems, type Group, type VerifiedEvent } from "./sort";

const entries: Entry[] = [
  { id: "E1", date: "2027-01-10", kind: "email", author: "policyholder", text: "Please pay for the fence. It costs $1,000.", amount: 1000 },
  { id: "E2", date: "2027-01-20", kind: "call", author: "adjuster", text: "We do not pay for the fence." },
  { id: "E3", date: "2027-01-25", kind: "payment", author: "system", text: "Fence paid $1,000.", amount: 1000 },
  { id: "E4", date: "2027-01-26", kind: "payment", author: "system", text: "Fence paid $400.", amount: 400 },
  { id: "E5", date: "2027-02-01", kind: "letter", author: "adjuster", letterId: "L1", text: "We are not paying for the fence. The fence is not a covered structure." },
  { id: "E6", date: "2027-02-02", kind: "letter", author: "adjuster", letterId: "L2", text: "We are not paying for the fence." },
  { id: "E7", date: "2027-02-03", kind: "note", author: "policyholder", text: "Never mind the fence." },
  { id: "E8", date: "2027-02-04", kind: "note", author: "adjuster", text: "Hotel payments end today." },
  { id: "E9", date: "2027-02-05", kind: "note", author: "adjuster", text: "Will look at the fence." },
  { id: "E10", date: "2027-01-22", kind: "call", author: "adjuster", text: "Told PH the fence is fine with me at $1,000.", amount: 1000 },
  { id: "E11", date: "2027-02-10", kind: "call", author: "adjuster", text: "Told PH we will not pay for the fence after all. The fence was rotten before the storm." },
  { id: "E12", date: "2027-02-12", kind: "note", author: "adjuster", text: "The reason I gave PH on 10 Feb was wrong. I have no reason on file. Fence stays unpaid for now." },
  { id: "E13", date: "2027-02-14", kind: "note", author: "adjuster", text: "Fence approval is taken back." },
];
const claim: ClaimFile = { ...exampleClaim, runDate: "2027-03-01", entries };
const E = (kind: VerifiedEvent["kind"], entryId: string, reason: string | null = null, takesBackReason?: boolean): VerifiedEvent => ({
  kind,
  entryId,
  date: entries.find((e) => e.id === entryId)!.date,
  quote: "q",
  item: "Fence",
  reason,
  ...(takesBackReason ? { takesBackReason } : {}),
});
const one = (events: VerifiedEvent[], links: Group["links"] = []) => sortItems(claim, [{ name: "Fence", events, links }])[0];
const link = (entryId: string, letterId: string, reason: string | null) => ({ letterId, entryId, quote: "q", reason });

describe("tray rules", () => {
  it("refused with no letter needs a letter", () => {
    expect(one([E("request", "E1"), E("refusal", "E2")])).toMatchObject({ tray: "needs_letter", whatHappened: "Refused by phone, 20 Jan" });
  });
  it("stopped with no letter needs a letter and goes to counsel", () => {
    expect(one([E("stop", "E8")])).toMatchObject({ tray: "needs_letter", flags: ["ask_counsel"], whatHappened: "Stopped, 4 Feb", days: 25 });
  });
  it("part paid with no letter needs a letter and shows the short amount", () => {
    expect(one([E("request", "E1"), E("part_payment", "E4")])).toMatchObject({ tray: "needs_letter", amountAsked: 1000, amountPaid: 400, amountOpen: 600, whatHappened: "Paid $400 of $1,000" });
  });
  it("a payment below the amount asked counts as part paid", () => {
    expect(one([E("request", "E1"), E("payment", "E4")])).toMatchObject({ tray: "needs_letter", amountOpen: 600 });
  });
  it("a letter that names the item and a reason makes it letter sent", () => {
    expect(one([E("request", "E1")], [link("E5", "L1", "The fence is not a covered structure.")])).toMatchObject({
      tray: "letter_sent",
      whatHappened: "Refused in letter L1, 1 Feb",
      reason: { text: "The fence is not a covered structure.", entryId: "E5" },
      letterLinks: [{ namesReason: true }],
    });
  });
  it("a letter that refuses with no reason still needs a letter", () => {
    expect(one([E("request", "E1")], [link("E6", "L2", null)])).toMatchObject({ tray: "needs_letter", whatHappened: "Refused in letter L2 with no reason, 2 Feb", reason: null, letterLinks: [{ namesReason: false }] });
  });
  it("paid in full later closes the item", () => {
    expect(one([E("request", "E1"), E("refusal", "E2"), E("payment", "E3")])).toMatchObject({ tray: "closed", amountPaid: 1000, amountOpen: 0, days: null, whatHappened: "Paid in full, 25 Jan" });
  });
  it("withdrawn closes the item", () => {
    expect(one([E("request", "E1"), E("withdrawal", "E7")])).toMatchObject({ tray: "closed", whatHappened: "Withdrawn, 3 Feb" });
  });
  it("closes even when a letter exists", () => {
    expect(one([E("request", "E1"), E("payment", "E3")], [link("E5", "L1", "x")]).tray).toBe("closed");
  });
  it("no answer is cannot tell", () => {
    expect(one([E("request", "E1"), E("pending", "E9")])).toMatchObject({ tray: "cannot_tell", whatHappened: "No answer after 5 Feb", flags: [] });
  });
  it("a refusal after a payment in full opens the item again and flags it", () => {
    expect(one([E("request", "E1"), E("payment", "E3"), E("refusal", "E11")])).toMatchObject({ tray: "needs_letter", flags: ["turned"], days: 19, whatHappened: "Refused by phone, 10 Feb, after it was paid" });
  });
  it("a refusal after an approval opens the item again, and the approval is not a payment", () => {
    expect(one([E("request", "E1"), E("approval", "E10"), E("refusal", "E11")])).toMatchObject({
      tray: "needs_letter",
      flags: ["turned"],
      amountAsked: 1000,
      amountPaid: null,
      amountOpen: 1000,
      whatHappened: "Refused by phone, 10 Feb, after it was approved",
    });
  });
  it("refused, then approved, is not turned", () => {
    expect(one([E("request", "E1"), E("refusal", "E2"), E("approval", "E10")])).toMatchObject({ tray: "cannot_tell", flags: [], whatHappened: "Refused, then approved, 22 Jan. The amounts are not stated" });
  });
  it("approved with nothing after it closes the item", () => {
    expect(one([E("request", "E1"), E("approval", "E10")])).toMatchObject({ tray: "closed", whatHappened: "Approved, 22 Jan" });
  });
  it("a stop after an approval is turned", () => {
    expect(one([E("approval", "E10"), E("stop", "E8")])).toMatchObject({ tray: "needs_letter", flags: ["turned", "ask_counsel"], whatHappened: "Stopped, 4 Feb, after it was approved" });
  });
  it("a refusal after a withdrawal is a conflict and cannot tell", () => {
    expect(one([E("request", "E1"), E("withdrawal", "E7"), E("refusal", "E11")])).toMatchObject({ tray: "cannot_tell", flags: ["conflict"] });
  });
  it("a letter older than the refusal after the yes is not its answer", () => {
    expect(one([E("request", "E1"), E("payment", "E3"), E("refusal", "E11")], [link("E5", "L1", "The fence is not a covered structure.")])).toMatchObject({ tray: "cannot_tell", flags: ["conflict"] });
  });
  it("a payment before a stop does not close or conflict", () => {
    expect(one([E("payment", "E3"), E("stop", "E8")])).toMatchObject({ tray: "needs_letter", flags: ["ask_counsel"] });
  });
});

describe("flags, days and counts", () => {
  it("flags may be late and ask counsel after more than 40 days", () => {
    expect(one([E("request", "E1"), E("refusal", "E2")])).toMatchObject({ days: 50, flags: ["may_be_late", "ask_counsel"] });
  });
  it("does not flag at exactly 40 days", () => {
    const c = { ...claim, runDate: "2027-02-19" };
    expect(sortItems(c, [{ name: "Fence", events: [E("request", "E1"), E("refusal", "E2")], links: [] }])[0]).toMatchObject({ days: 40, flags: [] });
  });
  it("counts days from the stop when there is no request", () => {
    expect(one([E("refusal", "E2")]).days).toBe(40);
  });
  it("counts each repeated request once and makes one row", () => {
    const items = sortItems(claim, [{ name: "Fence", events: [E("request", "E1"), E("request", "E1"), E("request", "E9"), E("refusal", "E2")], links: [] }]);
    expect(items).toHaveLength(1);
    expect(items[0].repeatCount).toBe(2);
  });
  it("takes the reason from a verified refusal quote only", () => {
    expect(one([E("refusal", "E2", "We do not pay")]).reason).toEqual({ text: "We do not pay", entryId: "E2" });
    expect(one([E("refusal", "E2")]).reason).toBeNull();
  });
  it("joins the reasons of every no after the last yes, in date order", () => {
    const r = one([E("request", "E1"), E("refusal", "E2", "We do not pay for the fence."), E("refusal", "E11", "The fence was rotten before the storm.")]).reason;
    expect(r).toEqual({ text: "We do not pay for the fence. The fence was rotten before the storm.", entryId: "E11" });
  });
  it("drops a reason from before the last payment", () => {
    const r = one([E("request", "E1"), E("refusal", "E2", "We do not pay for the fence."), E("payment", "E3"), E("refusal", "E11", "The fence was rotten before the storm.")]).reason;
    expect(r).toEqual({ text: "The fence was rotten before the storm.", entryId: "E11" });
  });
  it("keeps the reason of a stop that a payment follows", () => {
    expect(one([E("stop", "E2", "Home is fit to live in."), E("payment", "E3")]).reason).toEqual({ text: "Home is fit to live in.", entryId: "E2" });
  });
  it("keeps a reason once when two entries give it", () => {
    expect(one([E("refusal", "E2", "We do not pay"), E("refusal", "E11", "We do not pay for the fence")]).reason).toEqual({ text: "We do not pay for the fence", entryId: "E11" });
  });
  it("has no reason when a later entry takes the reason back", () => {
    const i = one([E("request", "E1"), E("refusal", "E11", "The fence was rotten before the storm."), E("refusal", "E12", null, true)]);
    expect(i.reason).toBeNull();
    expect(i.events.at(-1)).toMatchObject({ entryId: "E12", takesBackReason: true });
  });
  it("keeps the older reason when the latest refusal only says no again", () => {
    expect(one([E("request", "E1"), E("refusal", "E2", "We do not pay for the fence."), E("refusal", "E11")]).reason).toEqual({ text: "We do not pay for the fence.", entryId: "E2" });
  });
  it("keeps only the new reason when an entry replaces an old one", () => {
    const r = one([E("request", "E1"), E("refusal", "E2", "We do not pay for the fence."), E("refusal", "E11", "The fence was rotten before the storm.", true), E("refusal", "E12")]).reason;
    expect(r).toEqual({ text: "The fence was rotten before the storm.", entryId: "E11" });
  });
  it("keeps the reason when one of two events in the latest entry gives it", () => {
    expect(one([E("refusal", "E11"), E("refusal", "E11", "The fence was rotten before the storm.")]).reason).toEqual({ text: "The fence was rotten before the storm.", entryId: "E11" });
  });
  it("keeps the order of two reasons in one entry", () => {
    expect(one([E("request", "E1"), E("refusal", "E11", "A."), E("refusal", "E11", "Also B.")]).reason?.text).toBe("A. Also B.");
  });
  it("drops the reason of a stop that a later approval took back", () => {
    const i = one([E("request", "E1"), E("stop", "E2", "House is fit to live in."), E("approval", "E10"), E("refusal", "E11", "The fence was rotten before the storm.")]);
    expect(i.tray).toBe("needs_letter");
    expect(i.reason?.text).toBe("The fence was rotten before the storm.");
  });
  it("lets the refusal decide when one entry holds an approval and a refusal of the item", () => {
    const i = one([E("request", "E1"), E("approval", "E10"), E("refusal", "E11", "The fence was rotten before the storm."), E("approval", "E13"), E("refusal", "E13")]);
    expect(i).toMatchObject({ tray: "needs_letter", reason: { text: "The fence was rotten before the storm.", entryId: "E11" } });
    expect(i.flags).toContain("turned");
    expect(i.whatHappened).toBe("Refused in a note, 14 Feb, after it was approved");
  });
  it("counts the days of a turned item from the refusal after the yes", () => {
    const i = one([E("request", "E1"), E("approval", "E10"), E("refusal", "E11")]);
    expect(i.days).toBe(19);
    expect(i.flags).toContain("turned");
    expect(i.flags).not.toContain("may_be_late");
  });
  it("gives unique ids and orders stops first, then older items", () => {
    const g = (name: string, events: VerifiedEvent[]): Group => ({ name, events, links: [] });
    const items = sortItems(claim, [g("Fence", [E("request", "E9")]), g("Fence", [E("request", "E1"), E("refusal", "E2")]), g("Hotel", [E("stop", "E8")])]);
    expect(items.map((i) => i.id)).toEqual(["hotel", "fence-2", "fence"]);
  });
  it("puts every event in exactly one item", () => {
    const groups: Group[] = [{ name: "A", events: [E("request", "E1")], links: [] }, { name: "B", events: [E("refusal", "E2")], links: [], unjoined: true }];
    const items = sortItems(claim, groups);
    expect(items.flatMap((i) => i.events)).toHaveLength(2);
    expect(items.find((i) => i.name === "B")!.tray).toBe("cannot_tell");
  });
});

describe("an amount that the adjuster typed", () => {
  const base = { id: "E1", date: "2027-01-20", kind: "call" as const, author: "adjuster" as const };
  const asked = (text: string, more: { kind: "refusal"; quote: string }[] = []) =>
    sortItems({ ...exampleClaim, entries: [{ ...base, text }] }, [{ name: "Ducts", links: [], events: [{ kind: "request", entryId: "E1", date: base.date, quote: "PH asks for duct cleaning", item: "Ducts", reason: null }, ...more.map((m) => ({ ...m, entryId: "E1", date: base.date, item: "Ducts", reason: null }))] }])[0].amountAsked;
  it("counts when the entry only asks", () => expect(asked("PH asks for duct cleaning, quote is $520.")).toBe(520));
  it("does not count when the entry also answers", () => expect(asked("PH asks for duct cleaning. No, the limit is $500.", [{ kind: "refusal", quote: "No, the limit is $500." }])).toBeNull());
});
