"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TrayBadge } from "@/components/tray-badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { approvedHere, FLAG_LABEL, ACTION_LABEL, formatDate, formatMoney, NOTE_REQUIRED, type Action, type ClaimFile, type Decision, type Item } from "@/contract";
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

const OTHER: Action[] = ["pay_instead", "correct_claim", "reject_row", "send_to_counsel", "send_to_fraud", "not_now"];
const LINK = "rounded-sm text-link underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const WHY: Partial<Record<Action, string>> = { send_to_counsel: "Question for counsel", reject_row: "Reason for rejecting the row" };
const EFFECT: Partial<Record<Action, string>> = {
  pay_instead: "The item closes without a refusal letter.",
  reject_row: "The row is not a refusal.",
  send_to_counsel: "The item leaves the list and moves to counsel.",
  send_to_fraud: "The item moves to the fraud team.",
  correct_claim: "The row stays until the file shows no refusal or a letter is sent.",
  not_now: "The item stays where it is.",
};

export function DecisionPanel({ claim, runId, items, decisions, selectedItemId, onOpenEntry }: DecisionPanelProps) {
  const [writing, setWriting] = useState(false);
  const item = items.find((i) => i.id === selectedItemId) ?? null;
  const seen: Seen = { runId, lastDecisionId: decisions.at(-1)?.id ?? null };
  // The letter covers every item that needs one, and the selected item.
  const forLetter = items.filter((i) => i.tray === "needs_letter" || i.id === item?.id);

  if (writing)
    return (
      <div className="p-4">
        <LetterEditor key={forLetter.map((i) => i.id).join()} claim={claim} items={forLetter} seen={seen} onClose={() => setWriting(false)} onOpenEntry={onOpenEntry} />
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
  const letters = claim.entries.filter((e) => e.kind === "letter");
  const past = decisions.filter((d) => d.itemIds.includes(item.id)).reverse();
  return (
    <div className="flex flex-col gap-5 p-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{item.name}</h2>
          <TrayBadge tray={item.tray} />
        </div>
        <p className="mt-1 text-sm">{item.whatHappened}</p>
      </div>

      <dl className="grid grid-cols-3 gap-3 text-sm">
        <Fact label="Amount open" value={formatMoney(item.amountOpen)} />
        <Fact label="Days since request" value={item.days === null ? "Not stated" : String(item.days)} />
        <Fact label="Flags" value={item.flags.length ? item.flags.map((f) => FLAG_LABEL[f]).join(", ") : "None"} />
      </dl>

      <section aria-labelledby={`${item.id}-reason`}>
        <h3 id={`${item.id}-reason`} className="text-sm font-medium">
          Reason on file
        </h3>
        {item.reason ? (
          <p className="mt-1 text-sm">
            <q className="font-serif text-base italic">{item.reason.text}</q>&ensp;
            <button type="button" className={LINK} onClick={() => onOpenEntry(item.reason!.entryId)}>
              Open {item.reason.entryId}
            </button>
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No entry gives a reason. You must type one in the letter.</p>
        )}
      </section>

      <section aria-labelledby={`${item.id}-letters`}>
        <h3 id={`${item.id}-letters`} className="text-sm font-medium">
          Letters checked
        </h3>
        {item.letterLinks.length ? (
          <ul className="mt-1 text-sm">
            {item.letterLinks.map((l) => (
              <li key={l.letterId}>
                {l.letterId}, {l.namesReason ? "gives a reason" : "gives no reason"}{" "}
                <button type="button" className={LINK} onClick={() => onOpenEntry(l.entryId)}>
                  Open {l.entryId}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            {approvedHere(item) ? "A letter was approved here. This prototype did not send it." : "No letter found for this item."}
            {letters.length > 0 && " Letters checked: "}
            {letters.map((e, i) => (
              <span key={e.id}>
                {i > 0 && ", "}
                <button type="button" className={LINK} onClick={() => onOpenEntry(e.id)}>
                  {e.letterId} ({formatDate(e.date)})
                </button>
              </span>
            ))}
          </p>
        )}
      </section>

      <Actions item={item} claim={claim} seen={seen} onWrite={onWrite} />

      <section aria-labelledby={`${item.id}-past`}>
        <h3 id={`${item.id}-past`} className="text-sm font-medium">
          Past decisions
        </h3>
        {past.length ? (
          <ul className="mt-1 divide-y divide-border text-sm">
            {past.map((d) => (
              <li key={d.id} className="py-2">
                <span className="font-medium">{ACTION_LABEL[d.action]}</span>, <span className="tabular-nums">{formatDate(d.createdAt)}</span>
                {d.note && <p className="text-muted-foreground">{d.note}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No decision yet.</p>
        )}
      </section>
    </div>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
  </div>
);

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
      {item.tray !== "letter_sent" && (
        <Button size="lg" className="w-fit" onClick={onWrite}>
          Write the letter
        </Button>
      )}
      <div className="flex flex-wrap gap-2">
        {OTHER.map((a) => (
          <Button key={a} variant="outline" size="sm" onClick={() => (a === "not_now" ? submit(a, "") : setPending(a))}>
            {ACTION_LABEL[a]}
          </Button>
        ))}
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
