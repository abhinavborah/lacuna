import { PageHeader } from "@/components/page-header";
import { listClaims } from "@/db/queries";
import { WorklistView, type Params } from "@/features/worklist/worklist-view";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const p: Params = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  return (
    <>
      <PageHeader title="Worklist">Refusals in the claim files that no letter answers. All claims here are synthetic.</PageHeader>
      <WorklistView claims={await listClaims()} p={p} />
    </>
  );
}
