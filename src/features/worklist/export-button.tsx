"use client";

import { Button } from "@/components/ui/button";

/** Makes the file in the browser from the CSV text the server built. */
export function ExportButton({ csv, disabled }: { csv: string; disabled: boolean }) {
  function download() {
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "worklist.csv" });
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Button variant="outline" onClick={download} disabled={disabled}>
      Export
    </Button>
  );
}
