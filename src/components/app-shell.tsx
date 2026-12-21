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
        <svg aria-hidden className="absolute size-0">
          <linearGradient id="post-blue" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#5c6df6" />
            <stop offset="1" stopColor="#2432b4" />
          </linearGradient>
        </svg>
        <Sidebar variant="inset">
          <SidebarHeader className="h-14 justify-center px-3">
            <Link href="/" className="flex w-fit items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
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
                        <Icon />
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
            <span className="ml-2 font-semibold">NoLetter</span>
          </div>
          {children}
        </SidebarInset>
        <AccessDialog />
        <Toaster position="bottom-right" />
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** An open envelope with the letter gone. The red edge is where it should be. */
function Mark() {
  return (
    <svg viewBox="0 0 26 20" className="h-5 w-6.5 shrink-0" aria-hidden>
      <path d="M1.5 5.5V15A3.5 3.5 0 0 0 5 18.5h16a3.5 3.5 0 0 0 3.5-3.5V5.5L13 13 1.5 5.5z" fill="#fff" />
      <path d="M3.2 3.1 13 9.4l9.8-6.3" fill="none" className="stroke-stamp" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
