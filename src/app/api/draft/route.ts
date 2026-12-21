import { z } from "zod";
import { getClaim } from "@/db/queries";
import { draftFromRules, draftLetter, getModel } from "@/engine";
import { checkAccess } from "@/lib/access";

export const maxDuration = 120;

const Body = z.object({ claimId: z.string(), itemIds: z.array(z.string()).min(1) });

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Choose at least one item." }, { status: 400 });
  const record = await getClaim(body.data.claimId);
  if (!record) return Response.json({ error: "This claim does not exist." }, { status: 404 });
  const items = record.items.filter((i) => body.data.itemIds.includes(i.id));
  if (items.length !== new Set(body.data.itemIds).size) return Response.json({ error: "An item was not found in the latest run." }, { status: 422 });
  const model = getModel();
  return Response.json(model ? await draftLetter(record.file, items, { model }) : draftFromRules(record.file, items));
}
