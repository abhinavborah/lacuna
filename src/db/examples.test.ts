import { expect, it } from "vitest";
import { checkDraft } from "@/contract";
import { seedClaims } from "@/data";
import { summarizeSide } from "@/components/sidebar/summary";
import { addDecision, listClaims, listDecisions, resetDemo } from "./queries";
import { getDb, seed } from "./client";
import { exampleDecisions, isExample } from "./examples";

it("has 4 to 6 examples that cover different actions and are marked", () => {
  expect(exampleDecisions.length).toBeGreaterThanOrEqual(4);
  expect(exampleDecisions.length).toBeLessThanOrEqual(6);
  expect(new Set(exampleDecisions.map((d) => d.action)).size).toBeGreaterThanOrEqual(4);
  expect(exampleDecisions.every((d) => isExample(d.id) && d.note.startsWith("Example reviewer"))).toBe(true);
  expect(exampleDecisions.every((d) => d.createdAt < "2026-12-21")).toBe(true);
});

it("the example letter passes the same gate as a real one", () => {
  const d = exampleDecisions.find((x) => x.action === "approve_letter")!;
  expect(checkDraft(d.draft!, seedClaims.find((c) => c.id === d.claimId)!)).toEqual([]);
});

it("a fresh database holds the examples, a restart adds none, a reset restores them", async () => {
  const ids = async () => (await listDecisions()).map((d) => d.id).sort();
  const first = exampleDecisions.map((d) => d.id).sort();
  expect(await ids()).toEqual(first);
  await seed(await getDb());
  expect(await ids()).toEqual(first);

  const run = (await listClaims()).find((c) => c.file.id === "C-0541")!.run!;
  await addDecision({ claimId: "C-0541", itemIds: ["cash"], runId: run.id, lastDecisionId: null, action: "not_now", note: "" }, []);
  expect(await ids()).toHaveLength(first.length + 1);
  await resetDemo();
  expect(await ids()).toEqual(first);
}, 30_000);

it("the sidebar count follows the examples", async () => {
  const side = summarizeSide(await listClaims());
  expect(side.decisions).toBe(exampleDecisions.length);
  const moved = exampleDecisions.filter((d) => ["approve_letter", "pay_instead", "reject_row", "send_to_counsel", "send_to_fraud"].includes(d.action)).length;
  const runs = (await listClaims()).flatMap((c) => (c.run ? [c.run] : []));
  expect(side.needsLetter).toBe(runs.flatMap((r) => r.items).filter((i) => i.tray === "needs_letter").length - moved);
});
