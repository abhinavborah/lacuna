import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { onHost } from "./host";

const hash = (s: string) => createHash("sha256").update(s).digest();

/**
 * Call first in every route that writes data or calls a model. Returns a Response to send back, or null when allowed.
 * On a host, writes stay closed until ACCESS_CODE is set. On Vercel they also need DATABASE_URL, because each server there has its own memory.
 * On a local machine they are open.
 */
export function checkAccess(req: Request): Response | null {
  const code = process.env.ACCESS_CODE;
  const readOnly = (why: string) => Response.json({ error: `This site is read only. ${why} is not set.` }, { status: 403 });
  if (process.env.VERCEL && !process.env.DATABASE_URL) return readOnly("DATABASE_URL");
  if (!code) return onHost() ? readOnly("ACCESS_CODE") : null;
  const given = req.headers.get("x-access-code") ?? "";
  return timingSafeEqual(hash(given), hash(code)) ? null : Response.json({ error: "Enter the access code to make changes." }, { status: 401 });
}
