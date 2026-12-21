import { resetDemo } from "@/db/queries";
import { checkAccess } from "@/lib/access";

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;
  await resetDemo();
  return Response.json({ ok: true });
}
