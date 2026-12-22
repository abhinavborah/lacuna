import { cookies } from "next/headers";
import { listClaims } from "@/db/queries";
import { ROWS_COOKIE, readPageSize } from "@/features/worklist/logic";
import { WorklistView, type Params } from "@/features/worklist/worklist-view";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const p: Params = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const size = readPageSize((await cookies()).get(ROWS_COOKIE)?.value);
  return <WorklistView claims={await listClaims()} p={p} size={size} />;
}
