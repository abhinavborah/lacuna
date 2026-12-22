import { describe, expect, it } from "vitest";
import type { ClaimEvent, ClaimFile, Entry, Item } from "@/contract";
import { draftLetter } from "./draft";
import { createMasker } from "./mask";
import type { ModelClient } from "./model";
import { reasonCheck } from "./reason-check";

const e = (id: string, date: string, text: string): Entry => ({ id, date, kind: "note", author: "adjuster", text });
const claim: ClaimFile = {
  id: "C-T1",
  title: "Test",
  state: "CA",
  status: "open",
  lossDate: "2025-01-01",
  noticeDate: "2025-01-01",
  runDate: "2025-04-01",
  policy: { form: "HO-3", provisions: [{ id: "p1", section: "D", title: "Living expenses", text: "We pay the increase in living costs while the home is not fit to live in." }] },
  entries: [
    e("E1", "2025-01-01", "Please pay the storage unit, the house is a mess."),
    e("E2", "2025-01-05", "Approved storage unit."),
    e("E3", "2025-01-10", "Mrs Ann Lee called about the shed."),
    e("E4", "2025-01-12", "Storage unit: house is fit to live in, so the family can move back."),
    e("E5", "2025-01-14", "Storage unit stopped. Contents are back in the house. Read the money clause aloud to PH."),
    e("E6", "2025-01-15", "Shed roof inspected."),
    e("E7", "2025-01-16", "Called vendor."),
    e("E8", "2025-01-17", "Vendor sent photos."),
    e("E9", "2025-01-20", "Storage unit costs are not covered after the move back."),
    e("E10", "2025-02-01", "Bookcase replacement asked."),
    e("E11", "2025-02-02", "Bookcase refused: business property."),
    e("E12", "2025-02-05", "File review."),
    e("E13", "2025-02-10", "Bookcase: the business property reason was wrong. No reason on file."),
    e("E14", "2025-03-01", "Dryer replacement asked, the dryer was old."),
    e("E15", "2025-03-02", "Dryer refused."),
    e("E16", "2025-03-03", "Dryer: vendor found lint fire in the vent."),
    e("E17", "2025-03-04", "Dryer refused again: it was not damaged by the fire."),
    e("E18", "2025-03-10", "Rug replacement asked."),
    e("E19", "2025-03-12", "Rug: the stain came out with one cleaning."),
    e("E20", "2025-03-14", "Rug is clean and fine. No replacement. Told PH."),
  ],
};
const ev = (kind: ClaimEvent["kind"], entryId: string): ClaimEvent => ({ kind, entryId, date: claim.entries.find((x) => x.id === entryId)!.date, quote: "x" });
const item = (id: string, events: ClaimEvent[], reason: Item["reason"], tray: Item["tray"] = "needs_letter"): Item => ({
  id,
  name: id,
  tray,
  whatHappened: "",
  events,
  letterLinks: [],
  amountAsked: null,
  amountPaid: null,
  amountOpen: null,
  days: null,
  flags: [],
  repeatCount: 1,
  reason,
});
const storage = item("storage", [ev("request", "E1"), ev("approval", "E2"), ev("stop", "E5")], { text: "Contents are back in the house. Read the money clause aloud to PH.", entryId: "E5" });
// E13 takes back the reason of E11, so the item has none.
const bookcase = item("bookcase", [ev("request", "E10"), ev("refusal", "E11"), { ...ev("refusal", "E13"), takesBackReason: true }], null);
// E15 refuses with no reason. It only says no, so it takes nothing back.
const dryer = item("dryer", [ev("request", "E14"), ev("refusal", "E15"), ev("refusal", "E17")], { text: "it was not damaged by the fire", entryId: "E17" });
const closed = item("closed", [ev("request", "E6")], null, "closed");

type Answer = { itemId: string; add: { entryId: string; text: string }[]; notes: string[] }[];
function fake(answer: Answer | Error, picks: unknown[] = []) {
  const prompts: string[] = [];
  const model: ModelClient = {
    mode: "cli",
    model: "fake",
    async generate(prompt, schema) {
      prompts.push(prompt);
      if (!prompt.startsWith("You check the reasons")) return { value: schema.parse({ picks }), inputTokens: 1, outputTokens: 1 };
      if (answer instanceof Error) throw answer;
      return { value: schema.parse({ items: answer }), inputTokens: 1, outputTokens: 1 };
    },
  };
  return { model, prompts };
}
const check = (answer: Answer | Error, items = [storage, bookcase, dryer, closed]) => {
  const f = fake(answer);
  return { out: reasonCheck(claim, items, createMasker(), f.model), prompts: f.prompts };
};

describe("reasonCheck", () => {
  it("asks once for all open items, with masked text and the entries near each refusal", async () => {
    const { out, prompts } = check([]);
    await out;
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain('<item id="storage">');
    expect(prompts[0]).toContain('<item id="dryer">');
    expect(prompts[0]).not.toContain('<item id="closed">');
    expect(prompts[0]).not.toContain("Ann Lee");
    expect(prompts[0]).toMatch(/E3 \| 2025-01-10 \| near \| \[NAME_\d+\] called about the shed\./);
    // E9 is four entries after the stop, but it names the storage unit after the approval, so it is shown as named. E10 is not shown.
    const block = prompts[0].split('<item id="storage">')[1].split("</item>")[0];
    expect(block).toContain("E8 |");
    expect(block).toContain("E9 | 2025-01-20 | named | Storage unit costs");
    expect(block).not.toContain("E10 |");
  });

  it("keeps a span from a neighbour entry and drops a note to staff", async () => {
    const [s] = await check([{ itemId: "storage", add: [{ entryId: "E4", text: "house is fit to live in, so the family can move back" }], notes: ["Read the money clause aloud to PH."] }]).out;
    expect(s.reason).toEqual({ text: "house is fit to live in, so the family can move back. Contents are back in the house.", entryId: "E5" });
  });

  it("keeps a span from a later entry that names the item, far from the stop", async () => {
    const [s] = await check([{ itemId: "storage", add: [{ entryId: "E9", text: "Storage unit costs are not covered after the move back." }], notes: [] }], [storage]).out;
    expect(s.reason).toEqual({ text: "Contents are back in the house. Read the money clause aloud to PH. Storage unit costs are not covered after the move back.", entryId: "E9" });
  });

  it("drops a span before the last approval, one not in the entry, and one from an entry not shown", async () => {
    const answer = [
      {
        itemId: "storage",
        add: [
          { entryId: "E1", text: "the house is a mess" },
          { entryId: "E4", text: "house is safe to live in" },
          { entryId: "E16", text: "vendor found lint fire in the vent" },
          { entryId: "E99", text: "x" },
        ],
        notes: ["read the money clause", "not in the reason"],
      },
    ];
    const [s] = await check(answer).out;
    // "read the money clause" differs in case, so it is not an exact span and stays.
    expect(s).toBe(storage);
  });

  it("does not add back a reason that a later entry took back", async () => {
    const out = await check([
      { itemId: "bookcase", add: [{ entryId: "E11", text: "business property" }, { entryId: "E13", text: "business property" }], notes: [] },
      { itemId: "dryer", add: [{ entryId: "E16", text: "vendor found lint fire in the vent" }], notes: [] },
    ]).out;
    expect(out[1]).toBe(bookcase);
    expect(out[2].reason).toEqual({ text: "vendor found lint fire in the vent. it was not damaged by the fire", entryId: "E17" });
  });

  it("with no reason and no take-back, adds from the refusal's own entry and from the entry before it", async () => {
    const rug = item("rug", [ev("request", "E18"), ev("refusal", "E20")], null);
    const [r] = await check([{ itemId: "rug", add: [{ entryId: "E20", text: "Rug is clean and fine." }, { entryId: "E19", text: "the stain came out with one cleaning" }], notes: [] }], [rug]).out;
    expect(r.reason).toEqual({ text: "the stain came out with one cleaning. Rug is clean and fine.", entryId: "E20" });
  });

  it("does not count an approval as the last yes when its entry also refuses the item", async () => {
    const rug = item("rug", [ev("approval", "E18"), ev("approval", "E20"), ev("refusal", "E20")], null);
    const [r] = await check([{ itemId: "rug", add: [{ entryId: "E19", text: "the stain came out with one cleaning" }], notes: [] }], [rug]).out;
    expect(r.reason).toEqual({ text: "the stain came out with one cleaning", entryId: "E19" });
  });

  it("gives no reason when the whole reason was a note to staff", async () => {
    const only = { ...storage, reason: { text: "Read the money clause aloud to PH.", entryId: "E5" } };
    const [s] = await check([{ itemId: "storage", add: [], notes: ["Read the money clause aloud to PH."] }], [only]).out;
    expect(s.reason).toBeNull();
  });

  it("keeps the items as they are when the model fails", async () => {
    const items = [storage, bookcase];
    expect(await check(new Error("down"), items).out).toBe(items);
  });
});

describe("draftLetter with the reason check", () => {
  it("explains the checked reason, and keeps the reasons from rules when the check fails", async () => {
    const pick = [{ itemId: "storage", fact: "house is fit to live in", provisionId: "p1", quote: "while the home is not fit to live in", application: "The house is fit to live in again, so we stop paying for the storage unit." }];
    const ok = fake([{ itemId: "storage", add: [{ entryId: "E4", text: "house is fit to live in, so the family can move back" }], notes: ["Read the money clause aloud to PH."] }], pick);
    const d = await draftLetter(claim, [storage], { model: ok.model });
    expect(ok.prompts).toHaveLength(2);
    expect(ok.prompts[1]).toContain("reason in the file (from E5, dated 2025-01-14): house is fit to live in, so the family can move back. Contents are back in the house.");
    expect(d.sections[0]).toMatchObject({ reason: "house is fit to live in, so the family can move back. Contents are back in the house.", reasonSource: "E5", provisionId: "p1", application: pick[0].application });

    const turned = fake([], pick);
    await draftLetter(claim, [{ ...storage, flags: ["turned"] }], { model: turned.model });
    expect(turned.prompts[1]).toContain("E1 (before the approval, not the current decision): Please pay the storage unit");
    expect(turned.prompts[1]).toContain("  E2: Approved storage unit.");
    expect(turned.prompts[1]).toContain("  E5: Storage unit stopped.");
    expect(ok.prompts[1]).not.toContain("not the current decision");

    const down = fake(new Error("down"), pick);
    const d2 = await draftLetter(claim, [storage], { model: down.model });
    expect(d2.sections[0]).toMatchObject({ reason: storage.reason!.text, provisionId: "p1" });
  });
});
