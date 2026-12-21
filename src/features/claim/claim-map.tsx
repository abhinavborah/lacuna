"use client";

import { useEffect, useRef, useState } from "react";
import { TRAY_LABEL, approvedHere, formatMoney, type Item } from "@/contract";
import { formatDate } from "@/contract/labels";
import { Envelope } from "@/components/envelope";
import { Tag, TrayBadge } from "@/components/tray-badge";
import { cn } from "@/lib/utils";
import { KIND_LABEL, answersOf, groupItems, hasLetterGap, lettersOf, requestsOf } from "./map-model";

type Props = {
  items: Item[];
  selectedId: string | null;
  onSelect: (itemId: string) => void;
  onOpenEntry: (itemId: string, entryId: string, quote: string) => void;
};

const shortDate = (iso: string) => formatDate(iso).replace(/ \d{4}$/, "");
const FLAG_LABEL = { may_be_late: "May be late", ask_counsel: "Ask counsel", conflict: "Entries conflict" } as const;

/** Request, answer and letter in three columns, one row per item. Real HTML. The lines are SVG. */
export function ClaimMap({ items, selectedId, onSelect, onOpenEntry }: Props) {
  const groups = groupItems(items);
  const first = groups.find((g) => g.tray === "needs_letter");
  const rest = groups.filter((g) => g.tray !== "needs_letter");
  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mb-3 hidden grid-cols-[1fr_2.5rem_1fr_2.5rem_1fr] bg-background px-4 pb-1 text-sm font-medium text-muted-foreground md:grid" aria-hidden>
        <span>Request</span>
        <span />
        <span>Answer</span>
        <span />
        <span>Letter</span>
      </div>
      {first ? (
        <section aria-label={TRAY_LABEL.needs_letter} className="flex flex-col gap-2">
          {first.items.map((i) => (
            <Row key={i.id} item={i} selected={i.id === selectedId} {...{ onSelect, onOpenEntry }} />
          ))}
        </section>
      ) : (
        <p className="px-4 text-sm text-muted-foreground">No item needs a letter.</p>
      )}
      {rest.map((g) => (
        <Folded key={g.tray} label={TRAY_LABEL[g.tray]} count={g.items.length} forceOpen={g.items.some((i) => i.id === selectedId)}>
          {g.items.map((i) => (
            <Row key={i.id} item={i} quiet selected={i.id === selectedId} {...{ onSelect, onOpenEntry }} />
          ))}
        </Folded>
      ))}
    </div>
  );
}

function Folded({ label, count, forceOpen, children }: { label: string; count: number; forceOpen: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <details open={open || forceOpen} onToggle={(e) => setOpen(e.currentTarget.open)} className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
        {label}
        <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
      </summary>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </details>
  );
}

function Row({ item, selected, quiet, onSelect, onOpenEntry }: { item: Item; selected: boolean; quiet?: boolean } & Pick<Props, "onSelect" | "onOpenEntry">) {
  const row = useRef<HTMLElement>(null);
  // The map is a short scroll box while an item is open, so the open row must come into view.
  useEffect(() => {
    if (selected) row.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const requests = requestsOf(item);
  const answers = answersOf(item);
  const letters = lettersOf(item);
  const gap = hasLetterGap(item);
  const facts = [item.amountOpen !== null && `${formatMoney(item.amountOpen)} open`, item.days !== null && `${item.days} days`, item.repeatCount > 1 && `asked ${item.repeatCount} times`].filter(Boolean);
  return (
    <article ref={row} className={cn("rounded-xl border px-4 py-3", quiet ? "bg-background" : "bg-card", selected && "border-primary shadow-(--shadow-sheet) ring-1 ring-primary")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" aria-pressed={selected} onClick={() => onSelect(item.id)} className="rounded-md text-left text-base font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
          {item.name}
        </button>
        <TrayBadge tray={item.tray} />
        {item.flags.map((f) => (
          <Tag key={f}>{FLAG_LABEL[f]}</Tag>
        ))}
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">{[item.whatHappened, facts.join(", ")].filter(Boolean).join(". ")}</p>
      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-[1fr_2.5rem_1fr_2.5rem_1fr] md:items-center md:gap-0">
        <Cell title="Request" empty="No request found">
          {requests.map((e, n) => (
            <Node key={`${e.entryId}-${n}`} label={`${KIND_LABEL[e.kind]}, ${shortDate(e.date)}`} entryId={e.entryId} onClick={() => onOpenEntry(item.id, e.entryId, e.quote)} />
          ))}
        </Cell>
        <Line solid={requests.length > 0 && answers.length > 0} />
        <Cell title="Answer" empty="No answer found">
          {answers.map((e, n) => (
            <Node key={`${e.entryId}-${n}`} label={`${KIND_LABEL[e.kind]}, ${shortDate(e.date)}`} entryId={e.entryId} onClick={() => onOpenEntry(item.id, e.entryId, e.quote)} />
          ))}
        </Cell>
        <Line solid={answers.length > 0 && letters.length > 0} gap={gap} />
        <Cell title="Letter" empty={gap || approvedHere(item) ? undefined : "None"}>
          {letters.map((l) => (
            <Node key={`${l.letterId}-${l.entryId}`} label={`Letter ${l.letterId}`} note={l.namesReason ? undefined : "Letter gives no reason"} entryId={l.entryId} onClick={() => onOpenEntry(item.id, l.entryId, l.quote)} />
          ))}
          {gap && (
            <p className="flex items-center gap-2 rounded-lg border border-dashed border-stamp bg-amber px-2.5 py-1 text-sm font-medium text-amber-ink">
              <Envelope kind="empty" /> No letter
            </p>
          )}
          {approvedHere(item) && (
            <p className="w-fit origin-center -rotate-4 rounded-md border-2 border-primary px-2 py-0.5 text-sm font-semibold text-primary motion-safe:animate-[stamp_260ms_cubic-bezier(0.16,1,0.3,1)]">Approved, not sent</p>
          )}
        </Cell>
      </div>
    </article>
  );
}

function Cell({ title, empty, children }: { title: string; empty?: string; children: React.ReactNode }) {
  const none = Array.isArray(children) ? children.flat().filter(Boolean).length === 0 : !children;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-xs text-muted-foreground md:sr-only">{title}</p>
      {children}
      {none && empty && <p className="px-1 text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}

function Node({ label, note, entryId, onClick }: { label: string; note?: string; entryId: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}${note ? `, ${note}` : ""}. Open entry ${entryId} in the claim file`}
      className="flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-lg border bg-background px-2.5 py-1 text-left text-sm outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="truncate font-medium">{label}</span>
      <span className="truncate text-xs text-muted-foreground tabular-nums">
        {entryId}
        {note ? `, ${note}` : ""}
      </span>
    </button>
  );
}

/** The line between two columns. Dashed amber when a refusal has no letter. Hidden on a phone. */
function Line({ solid, gap }: { solid: boolean; gap?: boolean }) {
  return (
    <svg aria-hidden className={cn("hidden h-6 w-full md:block", gap ? "text-stamp" : "text-border")} preserveAspectRatio="none">
      {(solid || gap) && <line x1="0" x2="100%" y1="50%" y2="50%" stroke="currentColor" strokeWidth="2" strokeDasharray={gap ? "4 4" : undefined} />}
    </svg>
  );
}
