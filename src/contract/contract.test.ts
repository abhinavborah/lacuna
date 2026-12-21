import { describe, expect, it } from "vitest";
import { seedClaims } from "@/data";
import { savedRuns } from "@/runs";
import { exampleRun } from "@/runs/example";
import { answersIn, applyDecisions, checkDraft, openingLine, renderLetter, keepIds, ClaimFileSchema, DecisionInputSchema, DraftSchema, RunResultSchema, type Decision, type Draft } from ".";

const claim = seedClaims.find((c) => c.id === "C-0412")!;
const draft: Draft = {
  claimId: claim.id,
  reviewNotice: "You may ask the Department of Insurance to review this.",
  timeLimit: "The last day for a lawsuit is 1 March 2029.",
  sections: [{ itemId: "meals", itemName: "Meals", opening: "We are not paying for this item: Meals.", reason: "Meals with family are a normal cost.", reasonSource: "E12", provisionId: "cov-d", provisionQuote: "any necessary increase in living expenses", application: "Meals with family are not an increase in living expenses.", provisionFits: true }],
};
const decide = (action: Decision["action"], at: string, answers = answersIn(exampleRun.items.find((i) => i.id === "meals")!)): Decision => ({ id: at, claimId: claim.id, itemIds: ["meals"], action, note: "x", createdAt: at, seen: [{ itemId: "meals", name: "Meals", answers }] });

describe("shipped data", () => {
  it.each(seedClaims)("claim $id fits the schema", (c) => void ClaimFileSchema.parse(c));
  it.each(savedRuns)("run $id quotes its claim word for word", (r) => {
    RunResultSchema.parse(r);
    const text = new Map(seedClaims.find((c) => c.id === r.claimId)!.entries.map((e) => [e.id, e.text]));
    for (const i of r.items) for (const q of [...i.events, ...i.letterLinks]) expect(text.get(q.entryId)).toContain(q.quote);
  });
});

describe("checkDraft", () => {
  it("passes a complete letter", () => expect(checkDraft(draft, claim)).toEqual([]));
  it.each([
    [{ reason: " " }, "no_reason"],
    [{ provisionId: null }, "no_provision"],
    [{ provisionQuote: "we never pay for meals" }, "quote_not_in_policy"],
    [{ provisionFits: false }, "not_confirmed"],
  ])("blocks %j", (change, code) => {
    expect(checkDraft({ ...draft, sections: [{ ...draft.sections[0], ...change }] }, claim).map((p) => p.code)).toEqual([code]);
  });
  it("blocks an empty letter", () => expect(checkDraft({ ...draft, sections: [] }, claim)[0].code).toBe("no_items"));
});

describe("letter text", () => {
  const item = (id: string) => exampleRun.items.find((i) => i.id === id)!;
  it("says what the file shows", () => {
    expect(openingLine(item("cleaning"))).toBe("We paid $1,700 of the $2,300 asked for this item: Cleaning. We are not paying the other $600.");
    expect(openingLine(item("housing-payments"))).toBe("We stopped paying for this item on 8 Mar 2027: Housing payments.");
    expect(openingLine(item("meals"))).toBe("We are not paying for this item: Meals.");
  });
  it("writes full sentences", () => expect(renderLetter({ ...draft, sections: [{ ...draft.sections[0], reason: "meals are normal cost" }] }, claim)).toContain("Meals. Meals are normal cost. Section"));
  it("blocks a notice with an empty field", () => expect(checkDraft({ ...draft, reviewNotice: "Ask the state: [address]." }, claim).map((p) => p.code)).toEqual(["notice_not_filled"]));
  it("puts the explanation after the quote and the time limit at the end", () => {
    const text = renderLetter(draft, claim);
    expect(text).toContain('living expenses." Meals with family are not an increase');
    expect(text.endsWith("The last day for a lawsuit is 1 March 2029.")).toBe(true);
  });
  it("blocks a letter with no explanation, no time limit, or an open date", () => {
    const codes = (p: Partial<Draft>) => checkDraft({ ...draft, ...p }, claim).map((x) => x.code);
    expect(codes({ sections: [{ ...draft.sections[0], application: " " }] })).toEqual(["no_application"]);
    expect(codes({ timeLimit: "" })).toEqual(["no_time_limit"]);
    expect(codes({ timeLimit: "The last day is [date]." })).toEqual(["time_limit_not_filled"]);
  });
  it("reads an old saved draft that has neither field", () => {
    const old = { ...draft, timeLimit: undefined, sections: [{ ...draft.sections[0], application: undefined }] };
    expect(DraftSchema.parse(old)).toMatchObject({ timeLimit: "", sections: [{ application: "" }] });
  });
});

describe("decisions", () => {
  const items = exampleRun.items;
  const tray = (ds: Decision[]) => applyDecisions(items, ds).find((i) => i.id === "meals")!.tray;
  it("uses the latest decision, in time order", () => {
    expect(tray([decide("pay_instead", "2027-03-16T02:00:00Z"), decide("send_to_counsel", "2027-03-16T01:00:00Z")])).toBe("closed");
  });
  it("keeps the tray on not now", () => expect(tray([decide("not_now", "2027-03-16T01:00:00Z")])).toBe("needs_letter"));
  it("does not hide a refusal that the person did not see", () => expect(tray([decide("pay_instead", "2027-03-16T01:00:00Z", [])])).toBe("needs_letter"));
  it("keeps the row on correct claim", () => expect(tray([decide("correct_claim", "2027-03-16T01:00:00Z")])).toBe("needs_letter"));
  it("needs a note to reject", () => {
    expect(DecisionInputSchema.safeParse({ claimId: "C-0412", itemIds: ["meals"], runId: "r", lastDecisionId: null, action: "reject_row", note: " " }).success).toBe(false);
  });
});

describe("keepIds", () => {
  const old = exampleRun.items;
  it("keeps the old id when the name changes and the answer is the same", () => {
    const next = old.map((i) => (i.id === "meals" ? { ...i, id: "food-at-sister", name: "Food at sister" } : i));
    expect(keepIds(next, old).map((i) => i.id)).toEqual(old.map((i) => i.id));
  });
  it("never gives one id to two items", () => {
    const meals = old.find((i) => i.id === "meals")!;
    const other = { ...meals, events: [{ ...meals.events[0], entryId: "E1" }] };
    const ids = keepIds([other, meals], [meals]).map((i) => i.id);
    expect(ids).toEqual(["meals-2", "meals"]);
  });
});
