import { TRAY_LABEL, type Tray } from "@/contract";
import { cn } from "@/lib/utils";

const TONE: Record<Tray, string> = {
  needs_letter: "bg-amber bg-(image:--fill-missing) text-amber-ink",
  cannot_tell: "bg-sand bg-(image:--fill-quiet) text-foreground",
  letter_sent: "bg-mint text-mint-ink",
  closed: "bg-sand bg-(image:--fill-quiet) text-muted-foreground",
  counsel: "bg-accent text-accent-foreground",
  fraud: "bg-accent text-accent-foreground",
  rejected: "bg-sand bg-(image:--fill-quiet) text-muted-foreground",
  error: "bg-destructive/10 text-destructive",
};

/** Small gray label: flags and claim status. */
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex h-5.5 items-center whitespace-nowrap rounded-md bg-sand bg-(image:--fill-quiet) px-2 text-xs font-medium text-muted-foreground">{children}</span>;
}

export function TrayBadge({ tray, className }: { tray: Tray; className?: string }) {
  return <span className={cn("inline-flex h-5.5 items-center whitespace-nowrap rounded-md px-2 text-xs font-medium", TONE[tray], className)}>{TRAY_LABEL[tray]}</span>;
}
