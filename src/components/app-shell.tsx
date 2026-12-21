"use client";

import Image from "next/image";
import Link from "next/link";
import seal from "@/assets/seal.webp";
import { usePathname } from "next/navigation";
import { ClipboardPaste, FlaskConical, Inbox, ScrollText } from "lucide-react";
import { AccessDialog } from "@/components/access-dialog";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const NAV = [
  { href: "/worklist", label: "Worklist", icon: Inbox, also: "/claims" },
  { href: "/import", label: "Add a claim", icon: ClipboardPaste },
  { href: "/record", label: "Record", icon: ScrollText },
  { href: "/tests", label: "Test results", icon: FlaskConical },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <TooltipProvider>
      <SidebarProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
        <Sidebar variant="inset">
          <SidebarHeader className="h-14 justify-center px-3">
            <Link href="/" className="group/logo flex w-fit items-center gap-2 rounded-md px-1.5 font-serif text-xl font-medium tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <Mark />
              Lacuna
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {NAV.map(({ href, label, icon: Icon, also }) => (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton isActive={path === href || (also ? path.startsWith(also) : path.startsWith(`${href}/`))} render={<Link href={href} />}>
                        <Icon strokeWidth={1.6} className="transition-transform duration-200 ease-out group-hover/menu-button:scale-110" />
                        <span>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset id="main" className="min-w-0 overflow-clip">
          <div className="flex h-12 items-center border-b px-3 md:hidden">
            <SidebarTrigger />
            <span className="ml-2 flex items-center gap-2 font-serif text-lg font-medium"><Mark />Lacuna</span>
          </div>
          {children}
        </SidebarInset>
        <AccessDialog />
        <Toaster position="bottom-right" />
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** A wax seal. The gap in its ring is the lacuna. */
function Mark() {
  return <Image src={seal} alt="" unoptimized className="size-8 shrink-0 transition-transform duration-300 ease-out group-hover/logo:-rotate-12 group-active/logo:scale-90" />;
}
