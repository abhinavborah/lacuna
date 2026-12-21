"use client";

import Image from "next/image";
import Link from "next/link";
import seal from "@/assets/seal.webp";
import { useState } from "react";
import { AccessDialog } from "@/components/access-dialog";
import { Tour } from "@/components/tour";
import { ClaimsNav, MainNav, SideFooter } from "@/components/sidebar/sidebar-parts";
import type { SideSummary } from "@/components/sidebar/summary";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarProvider, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function AppShell({ side, children }: { side: SideSummary; children: React.ReactNode }) {
  const [tour, setTour] = useState(false);
  return (
    <TooltipProvider>
      <SidebarProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="h-14 justify-center px-3 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
            <Link href="/" className="group/logo flex w-fit items-center gap-2 rounded-md px-1.5 font-serif text-xl font-medium tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <Mark />
              <span className="group-data-[collapsible=icon]:hidden">Lacuna</span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <MainNav side={side} />
            <ClaimsNav side={side} />
          </SidebarContent>
          <SidebarFooter>
            <SideFooter onTour={() => setTour(true)} />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset id="main" className="min-w-0 overflow-clip">
          <div className="flex h-12 items-center border-b px-3 md:hidden">
            <SidebarTrigger data-tour="add" />
            <span className="ml-2 flex items-center gap-2 font-serif text-lg font-medium"><Mark />Lacuna</span>
          </div>
          {/* One frame for every app page: full width up to 104rem, then centered. */}
          <div className="mx-auto w-full max-w-[104rem]">{children}</div>
        </SidebarInset>
        <AccessDialog />
        <Tour open={tour} onOpen={setTour} />
        <Toaster position="bottom-right" />
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** A wax seal. The gap in its ring is the lacuna. */
function Mark() {
  return <Image src={seal} alt="" unoptimized className="size-8 shrink-0 transition-transform duration-300 ease-out group-hover/logo:-rotate-12 group-active/logo:scale-90" />;
}
