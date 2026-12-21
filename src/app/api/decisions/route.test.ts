import { beforeEach, expect, it } from "vitest";
import { checkDraft, openingLine, type Draft } from "@/contract";
import { getClaim, listDecisions, resetDemo } from "@/db/queries";
import { POST } from "./route";

async function send(body: Record<string, unknown>) {
  const now = await getClaim("C-0412");
  const seen = { runId: now!.run!.id, lastDecisionId: now!.decisions.at(-1)?.id ?? null };
  return POST(new Request("http://x/api/decisions", { method: "POST", body: JSON.stringify({ ...seen, ...body }) }));
}

async function goodDraft(): Promise<Draft> {
  const { file, items } = (await getClaim("C-0412"))!;
  const item = items.find((i) => i.id === "meals")!;
  const p = file.policy.provisions[0];
  return {
    claimId: "C-0412",
    sections: [{ itemId: "meals", itemName: item.name, opening: openingLine(item), reason: "Meals with family are normal cost.", reasonSource: "E12", provisionId: p.id, provisionQuote: p.text.slice(0, 20), application: "Normal meals are not an increase in cost.", provisionFits: true }],
    reviewNotice: "You can ask us to review this decision.",
    timeLimit: "The last day for a lawsuit is 1 March 2029.",
  };
}

beforeEach(resetDemo);

it("records an approved letter", async () => {
  const draft = await goodDraft();
  expect(checkDraft(draft, (await getClaim("C-0412"))!.file)).toEqual([]);
  const res = await send({ claimId: "C-0412", itemIds: ["meals"], action: "approve_letter", note: "", draft });
  expect(res.status).toBe(201);
  expect(await listDecisions("C-0412")).toHaveLength(1);
  expect((await getClaim("C-0412"))?.items.find((i) => i.id === "meals")?.tray).toBe("letter_sent");
});

it("rejects a draft that fails the check", async () => {
  const draft = await goodDraft();
  draft.sections[0].provisionFits = false;
  const res = await send({ claimId: "C-0412", itemIds: ["meals"], action: "approve_letter", note: "", draft });
  expect(res.status).toBe(422);
  expect((await res.json()).error).toContain("confirm that the provision fits");
  expect(await listDecisions("C-0412")).toEqual([]);
});

it("rejects items that are not in the run or not in the draft", async () => {
  const draft = await goodDraft();
  expect((await send({ claimId: "C-0412", itemIds: ["nope"], action: "pay_instead", note: "" })).status).toBe(422);
  expect((await send({ claimId: "C-0412", itemIds: ["cleaning"], action: "approve_letter", note: "", draft })).status).toBe(422);
  expect((await send({ claimId: "X-1", itemIds: ["meals"], action: "pay_instead", note: "" })).status).toBe(422);
});

it("asks for a note when the action needs one", async () => {
  const res = await send({ claimId: "C-0412", itemIds: ["meals"], action: "send_to_counsel", note: "  " });
  expect(res.status).toBe(422);
  expect((await res.json()).error).toBe("Give a reason");
  expect((await send({ claimId: "C-0412", itemIds: ["meals"], action: "send_to_counsel", note: "Is this late?" })).status).toBe(201);
});

it("answers 409 when the claim changed after the page was opened", async () => {
  const pay = { claimId: "C-0412", itemIds: ["meals"], action: "pay_instead", note: "" };
  expect((await send({ ...pay, runId: "old" })).status).toBe(409);
  expect((await send(pay)).status).toBe(201);
  expect((await send({ ...pay, lastDecisionId: null })).status).toBe(409);
});

it("rejects a letter that says more than the file", async () => {
  const draft = await goodDraft();
  draft.sections[0].opening = "We paid all of this.";
  expect((await send({ claimId: "C-0412", itemIds: ["meals"], action: "approve_letter", note: "", draft })).status).toBe(422);
});
