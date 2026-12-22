import type { Metadata } from "next";
import { StatusPage } from "@/components/status-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage code="404" lead="This page has no" word="file.">
      The address may be wrong, or this claim is not in Lacuna.
    </StatusPage>
  );
}
