"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <StatusPage code="Error" lead="Something went" word="wrong." action={<Button variant="outline" onClick={() => retry()}>Try again</Button>}>
      This page could not load. Nothing was saved or sent. Try again, or go back to the worklist.
    </StatusPage>
  );
}
