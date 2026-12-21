"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardPaste, FlaskConical, Inbox, ScrollText } from "lucide-react";
import { AccessDialog } from "@/components/access-dialog";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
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
        <Sidebar>
          <SidebarHeader className="px-4 py-4">
            <Link href="/" className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight">
              <Mark />
              NoLetter
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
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
          <SidebarFooter className="px-4 pb-4 text-xs leading-relaxed text-muted-foreground"><p>Prototype. All claims are synthetic. No letter is sent. 3D icons by <a href="https://www.thiings.co" className="underline underline-offset-2">Thiings</a>.</p></SidebarFooter>
        </Sidebar>
        <SidebarInset id="main" className="min-w-0">
          <div className="flex h-12 items-center border-b px-3 md:hidden">
            <SidebarTrigger />
            <span className="ml-2 font-heading font-bold">NoLetter</span>
          </div>
          {children}
        </SidebarInset>
        <AccessDialog />
        <Toaster position="bottom-right" />
      </SidebarProvider>
    </TooltipProvider>
  );
}

/** An envelope with its flap missing. */
function Mark() {
  return (
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
      <rect width="28" height="28" rx="7" className="fill-primary" />
      <path d="M7 10.5v8.25c0 .7.55 1.25 1.25 1.25h11.5c.7 0 1.25-.55 1.25-1.25V10.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 10.5l7 5 7-5" fill="none" stroke="#c5eedd" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 2.6" />
    </svg>
  );
}
