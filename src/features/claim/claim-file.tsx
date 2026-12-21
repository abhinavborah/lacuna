"use client";

import { useEffect, useMemo } from "react";
import type { ClaimFile as ClaimFileData } from "@/contract";
import { formatDate, formatMoney } from "@/contract/labels";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { byTime, matchesQuery, splitQuote } from "./map-model";

export type EntryFocus = { entryId: string; quote: string | null; nonce: number };

export const entryDomId = (id: string) => `entry-${id}`;

/** All entries in time order. A search box filters them. Entries of the selected item are tinted. */
export function ClaimFile({ claim, query, onQuery, marked, focus }: { claim: ClaimFileData; query: string; onQuery: (q: string) => void; marked: Set<string>; focus: EntryFocus | null }) {
  const sorted = useMemo(() => [...claim.entries].sort(byTime), [claim.entries]);
  const shown = useMemo(() => sorted.filter((e) => matchesQuery(e, query)), [sorted, query]);

  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById(entryDomId(focus.entryId));
    el?.scrollIntoView({ block: "center", behavior: "instant" });
    el?.focus({ preventScroll: true });
  }, [focus]);

  return (
    <section aria-labelledby="file-title" className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-col gap-2 border-b p-4">
        <div className="flex items-baseline justify-between gap-2 pr-9">
          <h2 id="file-title" className="text-base font-semibold">Claim file</h2>
          <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {shown.length === sorted.length ? `${sorted.length} entries` : `${shown.length} of ${sorted.length} entries`}
          </p>
        </div>
        <Input type="search" aria-label="Search the claim file" placeholder="Search text, id, date, kind or author" value={query} onChange={(e) => onQuery(e.target.value)} />
      </div>
      {shown.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No entry matches this search.</p>
      ) : (
        <ol data-lenis-prevent className="min-h-0 flex-1 divide-y overflow-y-auto">
          {shown.map((e) => {
            const parts = focus?.entryId === e.id ? splitQuote(e.text, focus.quote) : null;
            return (
              <li
                key={e.id}
                id={entryDomId(e.id)}
                tabIndex={-1}
                className={cn("scroll-mt-4 px-4 py-3 text-sm outline-none [contain-intrinsic-size:auto_96px] [content-visibility:auto] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", marked.has(e.id) && "bg-accent")}
              >
                <p className="flex items-baseline gap-x-2 text-xs text-muted-foreground tabular-nums">
                  <span>{formatDate(e.date)}, {e.kind === e.author ? e.kind : `${e.kind}, ${e.author}`}</span>
                  <span className="ml-auto">{e.amount !== undefined ? formatMoney(e.amount) : e.id}</span>
                </p>
                <p className={cn("mt-1 whitespace-pre-wrap break-words", e.author === "system" && !marked.has(e.id) ? "text-sm text-muted-foreground" : "font-serif text-base leading-snug")}>
                  {parts ? (
                    <>
                      {parts[0]}
                      <mark key={parts[1]} className="ink-in rounded-sm box-decoration-clone px-0.5 text-foreground">{parts[1]}</mark>
                      {parts[2]}
                    </>
                  ) : (
                    e.text
                  )}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
