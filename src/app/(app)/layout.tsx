import { AppShell } from "@/components/app-shell";
import { summarizeSide } from "@/components/sidebar/summary";
import { TourOffer } from "@/components/tour-offer";
import { listClaims } from "@/db/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell side={summarizeSide(await listClaims())}>{children}<TourOffer /></AppShell>;
}
