import { answersIn, checkDraft, DecisionInputSchema, openingLine } from "@/contract";
import { addDecision, getClaim } from "@/db/queries";
import { checkAccess } from "@/lib/access";

const bad = (error: string) => Response.json({ error }, { status: 422 });

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const parsed = DecisionInputSchema.safeParse(body);
  if (!parsed.success) return bad(parsed.error.issues.map((i) => i.message).join(". "));
  const input = parsed.data;

  const record = await getClaim(input.claimId);
  if (!record) return bad(`No claim ${input.claimId}.`);
  if (!record.run) return bad("Nobody has read this claim yet.");
  if (record.run.id !== input.runId || (record.decisions.at(-1)?.id ?? null) !== input.lastDecisionId)
    return Response.json({ error: "This claim has changed since you opened it. Load the page again." }, { status: 409 });
  const known = new Set(record.run.items.map((i) => i.id));
  const unknown = input.itemIds.filter((id) => !known.has(id));
  if (unknown.length) return bad(`These items are not in the current run: ${unknown.join(", ")}.`);

  if (input.action === "approve_letter" && input.draft) {
    const { draft } = input;
    if (draft.claimId !== input.claimId) return bad("The letter is for another claim.");
    const ids = draft.sections.map((s) => s.itemId);
    if (new Set(ids).size !== ids.length || ids.length !== input.itemIds.length || !input.itemIds.every((id) => ids.includes(id)))
      return bad("The items in the letter do not match the items you approved.");
    const names = new Map(record.run.items.map((i) => [i.id, i.name]));
    if (draft.sections.some((s) => s.itemName !== names.get(s.itemId))) return bad("An item name in the letter does not match the file.");
    const openings = new Map(record.run.items.map((i) => [i.id, openingLine(i)]));
    if (draft.sections.some((s) => s.opening !== openings.get(s.itemId))) return bad("The first sentence of an item does not match the file.");
    const problems = checkDraft(draft, record.file);
    if (problems.length) return bad(problems.map((p) => p.message).join(". "));
  }

  const seen = record.run.items.filter((i) => input.itemIds.includes(i.id)).map((i) => ({ itemId: i.id, name: i.name, answers: answersIn(i) }));
  return Response.json(await addDecision(input, seen), { status: 201 });
}
