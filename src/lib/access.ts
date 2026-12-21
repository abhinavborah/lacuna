import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const hash = (s: string) => createHash("sha256").update(s).digest();

/**
 * Call first in every route that writes data or calls a model. Returns a Response to send back, or null when allowed.
 * On a host, writes stay closed until ACCESS_CODE is set. On a local machine they are open.
 */
export function checkAccess(req: Request): Response | null {
  const code = process.env.ACCESS_CODE;
  if (!code) return process.env.VERCEL ? Response.json({ error: "This site is read only. ACCESS_CODE is not set." }, { status: 403 }) : null;
  const given = req.headers.get("x-access-code") ?? "";
  return timingSafeEqual(hash(given), hash(code)) ? null : Response.json({ error: "Enter the access code to make changes." }, { status: 401 });
}
