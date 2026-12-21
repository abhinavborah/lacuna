import { describe, expect, it } from "vitest";
import { checkDraft, DraftSchema } from "@/contract";
import { exampleClaim } from "@/data/example";
import { exampleRun } from "@/runs/example";
import { draftFromRules, draftLetter, reviewNotice } from "./draft";
import type { ModelClient } from "./model";

const items = exampleRun.items.filter((i) => ["meals", "cleaning"].includes(i.id));
const fakeModel = (picks: unknown): ModelClient => ({ mode: "cli", model: "fake", generate: async (_p, schema) => ({ value: schema.parse({ picks }), inputTokens: 1, outputTokens: 1 }) });

describe("review notice", () => {
  it("gives the California contact, and an empty field for other states", () => {
    expect(reviewNotice("CA")).toBe("If you believe that all or part of this claim was wrongly denied or rejected, you may ask the California Department of Insurance for a review: Consumer Services Division, 300 South Spring Street, South Tower, Los Angeles, CA 90013, telephone 1-800-927-4357.");
    expect(reviewNotice("OH")).toContain("[address] [telephone]");
  });
  it("uses the name of another state", () => {
    expect(reviewNotice("tx")).toContain("Texas Department of Insurance");
    expect(reviewNotice("DC")).toContain("District of Columbia Department of Insurance");
  });
});

describe("draftFromRules", () => {
  it("takes the reason from the item, leaves it empty when the file gives none, and never ticks the fit box", () => {
    const d = draftFromRules(exampleClaim, items);
    expect(DraftSchema.safeParse(d).success).toBe(true);
    expect(d.sections.map((s) => [s.itemId, s.reason, s.reasonSource, s.provisionId, s.provisionQuote, s.provisionFits])).toEqual([
      ["meals", "Meals with family are normal cost, not on ALE.", "E12", null, "", false],
      ["cleaning", "", null, null, "", false],
    ]);
    expect(checkDraft(d, exampleClaim).map((p) => p.code)).toContain("no_reason");
  });
});

describe("draftLetter", () => {
  it("keeps a quote that is in the policy and drops one that is not", async () => {
    const d = await draftLetter(exampleClaim, items, {
      model: fakeModel([
        { itemId: "meals", provisionId: "cov-d", quote: "we cover any necessary increase in living expenses" },
        { itemId: "cleaning", provisionId: "settle", quote: "we will pay whatever it costs" },
      ]),
    });
    expect(d.sections[0]).toMatchObject({ provisionId: "cov-d", provisionQuote: "we cover any necessary increase in living expenses", provisionFits: false });
    expect(d.sections[1]).toMatchObject({ provisionId: "settle", provisionQuote: "", provisionFits: false });
  });
  it("ignores an unknown provision and a reason from the model", async () => {
    const d = await draftLetter(exampleClaim, items, { model: fakeModel([{ itemId: "meals", provisionId: "nope", quote: "x", reason: "invented" }]) });
    expect(d.sections[0]).toMatchObject({ provisionId: null, provisionQuote: "", reason: "Meals with family are normal cost, not on ALE." });
    expect(d.sections[1].reason).toBe("");
  });
  it("falls back to the draft from rules when the model fails", async () => {
    const d = await draftLetter(exampleClaim, items, { model: { mode: "cli", model: "fake", generate: () => Promise.reject(new Error("down")) } });
    expect(d).toEqual(draftFromRules(exampleClaim, items));
  });
});
