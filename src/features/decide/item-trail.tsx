import Image from "next/image";
import seal from "@/assets/seal.webp";
import { approvedHere, formatDate, type ClaimEvent, type ClaimFile, type Item } from "@/contract";
import { cn } from "@/lib/utils";
import { TraceQuote } from "./trace-quote";

const DID: Record<ClaimEvent["kind"], string> = { request: "Asked", refusal: "Refused", stop: "Stopped", part_payment: "Part paid", payment: "Paid", approval: "Approved", withdrawal: "Withdrawn", pending: "No answer yet" };
const NO = new Set<ClaimEvent["kind"]>(["refusal", "stop", "part_payment"]);
const LINK = "rounded-sm underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** What happened to one item, in order, with the words from the file. It ends at the letter, or at the gap. */
export function ItemTrail({ claim, item, onOpenEntry }: { claim: ClaimFile; item: Item; onOpenEntry: (entryId: string) => void }) {
  const events = [...item.events].sort((a, b) => a.date.localeCompare(b.date));
  const letters = claim.entries.filter((e) => e.kind === "letter");
  const gap = item.tray === "needs_letter" && item.letterLinks.length === 0;
  const last = item.letterLinks.length > 0 || gap || approvedHere(item);
  return (
    <ol className="flex flex-col">
      {events.map((e, n) => (
        <Step key={`${e.entryId}-${n}`} label={DID[e.kind]} when={formatDate(e.date)} dot={NO.has(e.kind) ? "bg-amber-ink" : "bg-(--trail-dot)"} line={last || n < events.length - 1} dashed={gap && n === events.length - 1}>
          <Quote claim={claim} quote={e.quote} strong={NO.has(e.kind)} entryId={e.entryId} onOpen={onOpenEntry} />
        </Step>
      ))}
      {item.letterLinks.map((l, n) => (
        <Step key={`${l.letterId}-${l.entryId}`} label={`Letter ${l.letterId}`} when={l.namesReason ? "gives a reason" : "gives no reason"} dot="bg-mint-ink" line={n < item.letterLinks.length - 1}>
          <Quote claim={claim} quote={l.quote} entryId={l.entryId} onOpen={onOpenEntry} />
        </Step>
      ))}
      {gap && (
        <Step label="No letter" when={item.days === null ? "" : `${item.days} days`} tone="text-amber-ink" dot="border-2 border-dashed border-amber-ink bg-card">
          {letters.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Letters in this file, none about this item:{" "}
              {letters.map((l, i) => (
                <span key={l.id} className="whitespace-nowrap">
                  <button type="button" className={LINK} onClick={() => onOpenEntry(l.id)}>{l.letterId}</button>
                  {i < letters.length - 1 && ", "}
                </span>
              ))}
            </p>
          )}
        </Step>
      )}
      {approvedHere(item) && (
        <Step label="Letter approved" when="not sent" tone="text-mint-ink" dot="bg-mint-ink">
          <Image src={seal} alt="" unoptimized className="press size-14" />
        </Step>
      )}
    </ol>
  );
}

function Step({ label, when, dot, line, dashed, tone, children }: { label: string; when: string; dot: string; line?: boolean; dashed?: boolean; tone?: string; children?: React.ReactNode }) {
  return (
    <li className="relative pb-5 pl-7 last:pb-0">
      {line && <span aria-hidden className={cn("absolute top-3 -bottom-2 left-[5px] border-l-2", dashed ? "border-dashed border-stamp" : "border-border")} />}
      <span aria-hidden className={cn("absolute top-1.5 left-0 size-3 rounded-full", dot)} />
      <p className={cn("text-sm", tone)}><span className="font-semibold">{label}</span>{when && <span className={cn("ml-2 tabular-nums", !tone && "text-muted-foreground")}>{when}</span>}</p>
      {children && <div className="mt-1">{children}</div>}
    </li>
  );
}

/** The whole entry, so nobody has to look for the context. The quoted words are marked when they say no. */
function Quote({ claim, quote, strong, entryId, onOpen }: { claim: ClaimFile; quote: string; strong?: boolean; entryId: string; onOpen: (id: string) => void }) {
  const text = claim.entries.find((e) => e.id === entryId)?.text ?? quote;
  const at = text.indexOf(quote);
  const more = "mt-1 block font-sans text-xs text-muted-foreground underline underline-offset-4 transition-opacity group-hover/q:opacity-100 group-focus-visible/q:opacity-100 [@media(hover:hover)]:opacity-0";
  // The marked words are their own control (a trace card), so they cannot sit inside the open-the-file button.
  if (strong && at >= 0)
    return (
      <div className="group/q max-w-prose">
        <p className="font-serif text-lg leading-snug">
          {text.slice(0, at)}
          <mark className="box-decoration-clone rounded-sm ink-in px-0.5 text-foreground">
            <TraceQuote claim={claim} entryId={entryId} quote={quote} onOpen={onOpen} />
          </mark>
          {text.slice(at + quote.length)}
        </p>
        <button type="button" onClick={() => onOpen(entryId)} className={cn(more, "rounded-sm text-left outline-none focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50")}>
          Show in the claim file<span className="sr-only">, entry {entryId}</span>
        </button>
      </div>
    );
  return (
    <button type="button" onClick={() => onOpen(entryId)} className="group/q max-w-prose rounded-md text-left font-serif text-lg leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      {text}
      <span className={more}>Show in the claim file<span className="sr-only">, entry {entryId}</span></span>
    </button>
  );
}
