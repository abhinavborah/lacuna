import { PageHeader } from "@/components/page-header";
import { listClaims } from "@/db/queries";
import { buildRows } from "@/features/decide/record-rows";
import { RecordView } from "@/features/decide/record-view";

export default async function Page() {
  return (
    <>
      <PageHeader title="Record">The record shows what was decided and when. It does not show that a letter was enough or on time.</PageHeader>
      <RecordView rows={buildRows(await listClaims())} />
    </>
  );
}
