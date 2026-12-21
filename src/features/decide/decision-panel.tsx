"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ItemTrail } from "./item-trail";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FLAG_LABEL, ACTION_LABEL, formatDate, formatMoney, NOTE_REQUIRED, type Action, type ClaimFile, type Decision, type Item } from "@/contract";
import { api } from "@/lib/api";
import { LetterEditor, type Seen } from "./letter-editor";

/** Contract between the claim packet (renders it) and the decide packet (writes it). */
export type DecisionPanelProps = {
  claim: ClaimFile;
  /** The run on the screen. */
  runId: string;
  /** Items with decisions applied. */
  items: Item[];
  /** Oldest first. */
  decisions: Decision[];
  selectedItemId: string | null;
  onSelectItem: (itemId: string) => void;
  /** Shows an entry in the claim file next to the panel. */
  onOpenEntry: (entryId: string) => void;
};

const OTHER: Action[] = ["correct_claim", "reject_row", "send_to_counsel", "send_to_fraud", "not_now"];
const LINK = "rounded-sm text-link underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const WHY: Partial<Record<Action, string>> = { send_to_counsel: "Question for counsel", reject_row: "Reason for rejecting the row" };
const EFFECT: Partial<Record<Action, string>> = {
  pay_instead: "The item closes without a refusal letter.",
  reject_row: "The row moves to Rejected, because it is not a refusal.",
  send_to_counsel: "The item leaves the list and moves to counsel.",
  send_to_fraud: "The item moves to the fraud team.",
  correct_claim: "The row stays until the file shows no refusal or a letter is sent.",
  not_now: "The item stays where it is.",
};

export function DecisionPanel({ claim, runId, items, decisions, selectedItemId, onOpenEntry }: DecisionPanelProps) {
  const [writing, setWriting] = useState(false);
  const item = items.find((i) => i.id === selectedItemId) ?? null;
  const seen: Seen = { runId, lastDecisionId: decisions.at(-1)?.id ?? null };
  // The letter starts with the selected item. Every other item that needs a letter can be added.
  const forLetter = item ? [item, ...items.filter((i) => i.tray === "needs_letter" && i.id !== item.id)] : [];

  if (writing && item)
    return (
      <div className="p-4">
        <LetterEditor key={forLetter.map((i) => i.id).join()} claim={claim} items={forLetter} startWith={item.id} seen={seen} onClose={() => setWriting(false)} onOpenEntry={onOpenEntry} />
      </div>
    );
  if (!item)
    return (
      <div className="p-4 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">Choose an item</h2>
        <p className="mt-1">Select a row in the list to see what happened and to decide.</p>
      </div>
    );
  return <ItemView key={item.id} claim={claim} seen={seen} item={item} decisions={decisions} onOpenEntry={onOpenEntry} onWrite={() => setWriting(true)} />;
}

function ItemView({ claim, seen, item, decisions, onOpenEntry, onWrite }: { claim: ClaimFile; seen: Seen; item: Item; decisions: Decision[]; onOpenEntry: (id: string) => void; onWrite: () => void }) {
  const facts = [
    item.amountOpen !== null && ["Open amount", formatMoney(item.amountOpen)],
    item.days !== null && ["Days open", String(item.days)],
  ].filter((f) => f !== false);
  // The trail shows whole entries, so a reason needs its own line only when it is in another entry.
  const reason = item.reason && !item.events.some((e) => e.entryId === item.reason!.entryId) ? item.reason : null;
  const past = decisions.filter((d) => d.itemIds.includes(item.id)).reverse();
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_19rem]">
    <div className="flex min-w-0 flex-col gap-7 p-5 md:p-7">
      <div>
        <h2 className="font-serif text-3xl leading-tight font-medium">{item.name}</h2>
      </div>

      <div data-tour="trail">
        <ItemTrail claim={claim} item={item} onOpenEntry={onOpenEntry} />
      </div>

      {reason && (
        <p className="text-sm">
          Reason on file: <q className="font-serif text-base">{reason.text}</q>&ensp;
          <button type="button" className={LINK} onClick={() => onOpenEntry(reason.entryId)}>
            Open {reason.entryId}
          </button>
        </p>
      )}
      {!item.reason && item.tray === "needs_letter" && <p className="text-sm text-muted-foreground">No entry gives a reason. You must type one in the letter.</p>}

    </div>
    <aside aria-label="Your decision" className="flex flex-col gap-6 border-t bg-muted p-5 xl:rounded-r-xl xl:border-t-0 xl:border-l md:p-7">
      {facts.length > 0 && (
        <dl className="text-sm">
          {facts.map(([k, v]) => (
            <div key={v} className="flex justify-between gap-4 border-b py-2 first:pt-0"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>
          ))}
        </dl>
      )}
      {item.flags.length > 0 && <p className="-mt-3 text-sm text-amber-ink">{item.flags.map((f) => FLAG_LABEL[f]).join(". ")}.</p>}
      <Actions item={item} claim={claim} seen={seen} onWrite={onWrite} />

      {past.length > 0 && (
        <section aria-labelledby={`${item.id}-past`}>
          <h3 id={`${item.id}-past`} className="text-sm font-medium">Past decisions</h3>
          <ul className="mt-1 divide-y divide-border text-sm">
            {past.map((d) => (
              <li key={d.id} className="py-2">
                <span className="font-medium">{ACTION_LABEL[d.action]}</span>, <span className="tabular-nums">{formatDate(d.createdAt)}</span>
                {d.note && <p className="text-muted-foreground">{d.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
    </div>
  );
}

function Actions({ item, claim, seen, onWrite }: { item: Item; claim: ClaimFile; seen: Seen; onWrite: () => void }) {
  const router = useRouter();
  const uid = useId();
  const [pending, setPending] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsNote = pending !== null && NOTE_REQUIRED.has(pending);

  const close = () => {
    setPending(null);
    setNote("");
    setError(null);
  };
  async function submit(action: Action, text: string) {
    setBusy(true);
    setError(null);
    try {
      await api("/api/decisions", { claimId: claim.id, itemIds: [item.id], ...seen, action, note: text });
      toast.success(`${ACTION_LABEL[action]}: ${item.name}`);
      router.refresh();
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The decision was not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Decide" className="flex flex-col gap-3">
      <div data-tour="decide" className="flex flex-wrap items-center gap-2 xl:flex-col xl:items-stretch">
        {item.tray !== "letter_sent" && <Button size="lg" onClick={onWrite}>Write the letter</Button>}
        <Button variant="outline" size="lg" onClick={() => setPending("pay_instead")}>{ACTION_LABEL.pay_instead}</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="lg" />}>More <ChevronDown aria-hidden /></DropdownMenuTrigger>
          <DropdownMenuContent className="w-48">
            {OTHER.map((a) => (
              <DropdownMenuItem key={a} onClick={() => (a === "not_now" ? submit(a, "") : setPending(a))}>{ACTION_LABEL[a]}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {error && !pending && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending && ACTION_LABEL[pending]}: {item.name}
            </AlertDialogTitle>
            <AlertDialogDescription>{pending && EFFECT[pending]}</AlertDialogDescription>
          </AlertDialogHeader>
          {needsNote && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${uid}-note`}>{(pending && WHY[pending]) ?? "Reason"}</Label>
              <Textarea id={`${uid}-note`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy || (needsNote && !note.trim())} onClick={() => pending && submit(pending, note)}>
              {busy && <Spinner />}
              {pending && ACTION_LABEL[pending]}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
