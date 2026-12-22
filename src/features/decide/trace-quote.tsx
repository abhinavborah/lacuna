"use client";

import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { formatDate, type ClaimFile } from "@/contract";
import { byTime } from "@/features/claim/map-model";

const short = (t: string) => (t.length > 140 ? `${t.slice(0, 140).trimEnd()}...` : t);

/**
 * The marked words of a refusal. The trigger is a span, not a button: a button is drawn inline-block,
 * so a wrapped quote would jump to its own line and get one highlight box. The span keeps role and keys.
 * Click or press Enter to see where the entry sits in the file:
 * its id and date, and the entry before and after it. It reads the file only, so there is no model call.
 */
export function TraceQuote({ claim, entryId, quote, onOpen }: { claim: ClaimFile; entryId: string; quote: string; onOpen: (id: string) => void }) {
  const sorted = [...claim.entries].sort(byTime);
  const at = sorted.findIndex((e) => e.id === entryId);
  if (at < 0) return <>{quote}</>;
  const row = (label: string, e: (typeof sorted)[number] | undefined, here = false) => (
    <li className={here ? "rounded-md bg-accent px-2 py-1.5" : "px-2 py-1"}>
      <p className="text-xs text-muted-foreground tabular-nums">
        {label}: {e ? `${e.id}, ${formatDate(e.date)}` : "none"}
      </p>
      {e && <p className="mt-0.5 font-serif text-sm leading-snug">{short(e.text)}</p>}
      {!e && <p className="mt-0.5 text-sm text-muted-foreground">{label === "Before" ? "This is the first entry in the file." : "This is the last entry in the file."}</p>}
    </li>
  );
  return (
    <Popover>
      <PopoverTrigger nativeButton={false} render={<span />} className="cursor-pointer rounded-sm underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {quote}
        <span className="sr-only">, show where entry {entryId} sits in the file</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,calc(100vw-2rem))]">
        <PopoverTitle className="tabular-nums">Entry {entryId}, {formatDate(sorted[at].date)}</PopoverTitle>
        <PopoverDescription className="sr-only">The entry before and the entry after it in the claim file.</PopoverDescription>
        <ol className="flex flex-col gap-1">
          {row("Before", sorted[at - 1])}
          {row("This entry", sorted[at], true)}
          {row("After", sorted[at + 1])}
        </ol>
        <button type="button" onClick={() => onOpen(entryId)} className="w-fit rounded-sm text-sm text-link underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          Open the claim file at {entryId}
        </button>
      </PopoverContent>
    </Popover>
  );
}
