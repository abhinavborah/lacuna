import { expect, it } from "vitest";
import { answersIn } from "@/contract";
import { exampleClaim } from "@/data/example";
import { addClaim, addDecision, getClaim, listClaims, listDecisions, resetDemo } from "./queries";

it("stores a decision, moves the item and resets", async () => {
  const before = await getClaim("C-0412");
  expect(before?.items.find((i) => i.id === "meals")?.tray).toBe("needs_letter");
  const d = await addDecision({ claimId: "C-0412", itemIds: ["meals"], runId: "r", lastDecisionId: null, action: "pay_instead", note: "" }, [{ itemId: "meals", name: "Meals", answers: answersIn(before!.items.find((i) => i.id === "meals")!) }]);
  expect((await getClaim("C-0412"))?.items.find((i) => i.id === "meals")?.tray).toBe("closed");
  expect((await listDecisions())[0].id).toBe(d.id);

  await addClaim({ ...exampleClaim, id: "I-1" });
  await expect(addClaim({ ...exampleClaim, id: "I-1" })).rejects.toThrow();
  expect((await listClaims()).find((c) => c.file.id === "I-1")?.run).toBeNull();

  await resetDemo();
  expect(await listDecisions()).toEqual([]);
  expect(await getClaim("I-1")).toBeNull();
  expect((await getClaim("C-0412"))?.run).not.toBeNull();
}, 30_000);
