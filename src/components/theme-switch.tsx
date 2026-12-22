"use client";

import type { ReactElement } from "react";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const CHOICES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

/** The icon for the chosen theme. It shows System until the page has loaded, because the server does not know the choice. */
export function ThemeIcon(props: { className?: string; strokeWidth?: number }) {
  const { theme } = useTheme();
  const loaded = useSyncExternalStore(() => () => {}, () => true, () => false);
  const shown = loaded ? theme : "system";
  return shown === "light" ? <Sun aria-hidden {...props} /> : shown === "dark" ? <Moon aria-hidden {...props} /> : <Monitor aria-hidden {...props} />;
}

/** A menu with three choices: System, Light and Dark. The trigger is the caller's own button. */
export function ThemeSwitch({ trigger, side = "top", align = "start" }: { trigger: ReactElement; side?: "top" | "bottom"; align?: "start" | "end" }) {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent side={side} align={align} className="min-w-36">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={(v) => setTheme(String(v))}>
            {CHOICES.map(({ value, label, icon: Icon }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon aria-hidden strokeWidth={1.6} />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
