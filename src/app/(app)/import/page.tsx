import { PageHeader } from "@/components/page-header";
import { ImportForm } from "@/features/worklist/import-form";

export default function Page() {
  return (
    <>
      <PageHeader title="Add a claim">Paste a claim file, or choose a .txt file. One entry per line.</PageHeader>
      <ImportForm />
    </>
  );
}
