import { expect, it } from "vitest";
import { isExample } from "./examples";
import { answersIn } from "@/contract";
import { exampleClaim } from "@/data/example";
import { addClaim, addDecision, getClaim, listClaims, listDecisions, resetDemo } from "./queries";

it("stores a decision, moves the item and resets", async () => {
  const before = await getClaim("C-0541");
  expect(before?.items.find((i) => i.id === "cash")?.tray).toBe("needs_letter");
  const d = await addDecision({ claimId: "C-0541", itemIds: ["cash"], runId: "r", lastDecisionId: null, action: "pay_instead", note: "" }, [{ itemId: "cash", name: "Cash", answers: answersIn(before!.items.find((i) => i.id === "cash")!) }]);
  expect((await getClaim("C-0541"))?.items.find((i) => i.id === "cash")?.tray).toBe("closed");
  expect((await listDecisions()).at(-1)?.id).toBe(d.id);

  await addClaim({ ...exampleClaim, id: "I-1" });
  await expect(addClaim({ ...exampleClaim, id: "I-1" })).rejects.toThrow();
  expect((await listClaims()).find((c) => c.file.id === "I-1")?.run).toBeNull();

  await resetDemo();
  expect((await listDecisions()).every((d) => isExample(d.id))).toBe(true);
  expect(await getClaim("I-1")).toBeNull();
  expect((await getClaim("C-0541"))?.run).not.toBeNull();
}, 30_000);
