import { TRAY_LABEL, type Tray } from "@/contract";
import { cn } from "@/lib/utils";

const TONE: Record<Tray, string> = {
  needs_letter: "bg-amber text-amber-ink",
  cannot_tell: "border border-input bg-card text-foreground",
  letter_sent: "bg-mint text-accent-foreground",
  closed: "bg-sand text-muted-foreground",
  counsel: "bg-accent text-accent-foreground",
  fraud: "bg-accent text-accent-foreground",
  rejected: "bg-sand text-muted-foreground",
  error: "bg-destructive/10 text-destructive",
};

export function TrayBadge({ tray, className }: { tray: Tray; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium", TONE[tray], className)}>{TRAY_LABEL[tray]}</span>;
}
