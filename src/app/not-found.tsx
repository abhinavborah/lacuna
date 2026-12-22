import type { Metadata } from "next";
import { StatusPage } from "@/components/status-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage code="404" lead="This page has no" word="file.">
      The address may be wrong, or the claim is not in this prototype. All claims here are synthetic.
    </StatusPage>
  );
}
