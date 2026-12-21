import { PageHeader } from "@/components/page-header";
import { ImportForm } from "@/features/worklist/import-form";

export default function Page() {
  return (
    <>
      <PageHeader title="Add a claim">Add a claim file with one entry per line. You open the claim once it is added.</PageHeader>
      <ImportForm />
    </>
  );
}
