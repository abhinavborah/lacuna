import { PageHeader } from "@/components/page-header";
import { MAX_CHARS, MAX_LINES } from "@/engine/parse";
import { WINDOW } from "@/engine/pipeline";
import { ImportForm } from "@/features/worklist/import-form";

export default function Page() {
  return (
    <>
      <PageHeader title="Add a claim">
        Paste a claim file, or choose a .txt file. One entry per line.
        <span className="mt-1 block">
          Limit: {MAX_LINES} lines and {MAX_CHARS.toLocaleString("en-US")} characters. The file is read in windows of {WINDOW} entries, one model call each, so a long file costs more and takes longer.
        </span>
      </PageHeader>
      <ImportForm />
    </>
  );
}
