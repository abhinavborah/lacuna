import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import { getClaim } from "@/db/queries";
import { ClaimView } from "@/features/claim/claim-view";

const load = cache(getClaim);

export async function generateMetadata({ params }: PageProps<"/claims/[id]">) {
  const record = await load((await params).id);
  return { title: record ? `${record.file.title} (${record.file.id})` : "Claim not found" };
}

export default async function Page({ params }: PageProps<"/claims/[id]">) {
  const record = await load((await params).id);
  if (!record) notFound();
  return (
    <Suspense>
      <ClaimView record={record} />
    </Suspense>
  );
}
