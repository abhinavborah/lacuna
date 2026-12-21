import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { getClaim } from "@/db/queries";

export default async function Page({ params }: PageProps<"/claims/[id]">) {
  const record = await getClaim((await params).id);
  if (!record) notFound();
  return <PageHeader title={record.file.title} />;
}
