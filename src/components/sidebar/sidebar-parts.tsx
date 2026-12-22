"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ClipboardPaste, Compass, FlaskConical, Inbox, PanelLeftClose, ScrollText } from "lucide-react";
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { ThemeIcon, ThemeSwitch } from "@/components/theme-switch";
import type { SideSummary } from "./summary";

const count = (n: number) => n.toLocaleString("en-US");
const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

export function MainNav({ side }: { side: SummaryProp }) {
  const path = usePathname();
  const nav = [
    { href: "/worklist", label: "Worklist", icon: Inbox, n: side.needsLetter, brick: true, hint: plural(side.needsLetter, "item needs", "items need") + " a letter" },
    { href: "/import", label: "Add a claim", icon: ClipboardPaste },
    { href: "/record", label: "Record", icon: ScrollText, n: side.decisions, hint: plural(side.decisions, "decision", "decisions") },
    { href: "/tests", label: "Test results", icon: FlaskConical },
  ];
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {nav.map(({ href, label, icon: Icon, n, brick, hint }) => {
            const active = path === href;
            return (
              <SidebarMenuItem key={href} data-tour={href === "/import" ? "add" : undefined}>
                <SidebarMenuButton isActive={active} tooltip={label} aria-current={active ? "page" : undefined} render={<Link href={href} />}>
                  <Icon strokeWidth={1.6} className="transition-transform duration-200 ease-out group-hover/menu-button:scale-110" />
                  <span className="group-data-[collapsible=icon]:hidden">{label}</span>
                </SidebarMenuButton>
                {n !== undefined && (
                  <SidebarMenuBadge className={brick && n > 0 ? "text-amber-ink peer-hover/menu-button:text-amber-ink peer-data-active/menu-button:text-amber-ink" : "text-muted-foreground"}>
                    <span aria-hidden>{count(n)}</span>
                    <span className="sr-only">{hint}</span>
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

type SummaryProp = SideSummary;

export function ClaimsNav({ side }: { side: SummaryProp }) {
  const path = usePathname();
  if (!side.claims.length) return null;
  return (
    <SidebarGroup className="min-h-0 group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel className="justify-between">
        Claims <span aria-hidden className="font-normal">Needs a letter</span>
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5" aria-label="Claims">
          {side.claims.map((c) => {
            const href = `/claims/${c.id}`;
            const active = path === href;
            const said = c.needsLetter === null ? "not read yet" : plural(c.needsLetter, "item needs", "items need") + " a letter";
            return (
              <SidebarMenuItem key={c.id}>
                <SidebarMenuButton size="sm" isActive={active} aria-current={active ? "page" : undefined} aria-label={`${c.id}, ${c.title}, ${said}`} title={`${c.id}, ${c.title}, ${said}`} className={c.needsLetter === null ? "pr-16" : "pr-9"} render={<Link href={href} />}>
                  <span className="shrink-0 tabular-nums">{c.id}</span>
                  <span className="truncate text-sidebar-foreground/60">{c.title}</span>
                </SidebarMenuButton>
                <SidebarMenuBadge aria-hidden className={c.needsLetter ? "top-1 text-amber-ink peer-hover/menu-button:text-amber-ink peer-data-active/menu-button:text-amber-ink" : "top-1 text-muted-foreground"}>
                  {c.needsLetter === null ? "Not read" : count(c.needsLetter)}
                </SidebarMenuBadge>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function SideFooter({ onTour }: { onTour: () => void }) {
  const { setOpenMobile, toggleSidebar } = useSidebar();
  // A quiet dot on the first visit. It goes away once the tour has been taken.
  const [taken, setTaken] = useState(false);
  const unseen = useSyncExternalStore(() => () => {}, () => { try { return !localStorage.getItem("lacuna-tour"); } catch { return false; } }, () => false);
  const hint = unseen && !taken;
  const mac = useSyncExternalStore(() => () => {}, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);
  return (
    <>
      <p className="px-2 text-xs leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden">
        Synthetic claims.
      </p>
      <SidebarMenu className="gap-0.5">
        <SidebarMenuItem>
          <ThemeSwitch trigger={
            <SidebarMenuButton tooltip="Theme">
              <ThemeIcon strokeWidth={1.6} />
              <span className="group-data-[collapsible=icon]:hidden">Theme</span>
            </SidebarMenuButton>
          } />
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton id="take-tour" tooltip="Take the tour" onClick={() => { setOpenMobile(false); try { localStorage.setItem("lacuna-tour", "1"); } catch {} setTaken(true); onTour(); }}>
            <Compass strokeWidth={1.6} />
            <span className="group-data-[collapsible=icon]:hidden">Take the tour</span>
            {hint && <span aria-label="New" className="ml-auto size-1.5 rounded-full bg-primary group-data-[collapsible=icon]:hidden" />}
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem className="max-md:hidden">
          <SidebarMenuButton tooltip="Expand sidebar (Ctrl or Cmd B)" onClick={toggleSidebar} aria-keyshortcuts="Control+B Meta+B">
            <PanelLeftClose strokeWidth={1.6} className="group-data-[collapsible=icon]:rotate-180" />
            <span className="group-data-[collapsible=icon]:hidden">Collapse</span>
            <kbd className="ml-auto font-sans text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">{mac ? "Cmd B" : "Ctrl B"}</kbd>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  );
}
