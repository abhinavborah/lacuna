"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardPaste, FlaskConical, Inbox, ScrollText } from "lucide-react";
import { AccessDialog } from "@/components/access-dialog";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const NAV = [
  { href: "/", label: "Worklist", icon: Inbox, also: "/claims" },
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
            <Link href="/" className="flex w-fit items-center gap-2 rounded-md px-1.5 font-serif text-xl font-medium tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <Mark />
              NoLetter
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {NAV.map(({ href, label, icon: Icon, also }) => (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton isActive={path === href || (also ? path.startsWith(also) : path.startsWith(`${href}/`))} render={<Link href={href} />}>
                        <Icon strokeWidth={1.6} />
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
            <span className="ml-2 flex items-center gap-2 font-serif text-lg font-medium"><Mark />NoLetter</span>
          </div>
          {children}
        </SidebarInset>
        <AccessDialog />
        <Toaster position="bottom-right" />
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** A page where one line stops short. */
function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0">
      <rect x="3" y="1" width="18" height="22" rx="4" className="fill-primary" />
      <path d="M7.5 7h9M7.5 12h2M7.5 17h9" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
