import { randomInt } from "node:crypto";
import { z } from "zod";
import { ClaimFileSchema } from "@/contract";
import { addClaim } from "@/db/queries";
import { IMPORT_POLICY, parseEntries, validDate } from "@/engine/parse";
import { checkAccess } from "@/lib/access";

const date = z.string().refine(validDate, "Use the date format YYYY-MM-DD.");
const Body = z.object({
  title: z.string().trim().min(1, "Give the claim a title.").max(200),
  state: z.string().trim().length(2, "Use the 2 letter state code.").transform((s) => s.toUpperCase()),
  status: z.enum(["open", "paid", "closed"]),
  lossDate: date,
  noticeDate: date,
  runDate: date,
  text: z.string(),
});

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newId = () => `I-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: body.error.issues[0].message, lines: [] }, { status: 422 });
  const { text, ...head } = body.data;
  const { entries, problems } = parseEntries(text);
  if (problems.length) return Response.json({ error: `${problems.length} ${problems.length === 1 ? "line has" : "lines have"} a problem.`, lines: problems }, { status: 422 });

  for (let attempt = 0; ; attempt++) {
    const file = ClaimFileSchema.parse({ id: newId(), ...head, policy: IMPORT_POLICY, entries });
    try {
      await addClaim(file);
      return Response.json({ claimId: file.id });
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
}
