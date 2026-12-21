"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SelectBox } from "@/components/select-box";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ACTION_LABEL, checkDraft, DraftSchema, type GateProblem, openingLine, renderLetter, type ClaimFile, type Draft, type DraftSection, type Item } from "@/contract";
import { api } from "@/lib/api";

const emptySection = (i: Item): DraftSection => ({
  itemId: i.id,
  itemName: i.name,
  opening: openingLine(i),
  reason: i.reason?.text ?? "",
  reasonSource: i.reason?.entryId ?? null,
  provisionId: null,
  provisionQuote: "",
  application: "",
  provisionFits: false,
});

/** Falls back to the reasons in the file when the draft route fails. Never invents a reason. */
async function loadDraft(claim: ClaimFile, items: Item[]): Promise<{ draft: Draft; note: string | null }> {
  const fallback = (note: string) => ({ draft: { claimId: claim.id, sections: items.map(emptySection), reviewNotice: "", timeLimit: "" }, note });
  try {
    const res = await api("/api/draft", { claimId: claim.id, itemIds: items.map((i) => i.id) });
    const parsed = DraftSchema.safeParse(await res.json());
    if (!parsed.success) return fallback("The draft could not be used. The letter starts from the reasons in the file.");
    const have = new Map(parsed.data.sections.map((s) => [s.itemId, s]));
    return { draft: { ...parsed.data, sections: items.map((i) => have.get(i.id) ?? emptySection(i)) }, note: null };
  } catch {
    return fallback("The draft did not load. The letter starts from the reasons in the file.");
  }
}

export type Seen = { runId: string; lastDecisionId: string | null };

export function LetterEditor({ claim, items, startWith, seen, onClose, onOpenEntry }: { claim: ClaimFile; items: Item[]; /** The item that is ticked at the start. The others can be added. */ startWith: string; seen: Seen; onClose: () => void; onOpenEntry: (entryId: string) => void }) {
  const [loaded, setLoaded] = useState<{ draft: Draft; note: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    loadDraft(claim, items).then((r) => live && setLoaded(r));
    return () => {
      live = false;
    };
    // Load once per editor. The parent keys the editor by its item list.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const wait = useRef<HTMLDivElement>(null);
  // The button that opened the editor is gone, so keyboard focus waits here until the draft is in.
  useEffect(() => wait.current?.focus(), []);
  if (!loaded)
    return (
      <div ref={wait} tabIndex={-1} aria-busy="true" role="status" className="flex flex-col gap-4 outline-none" aria-label="Loading the draft">
        <h3 className="text-base font-semibold">Write the letter</h3>
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-8 w-full" />
        <span className="sr-only">Loading the draft</span>
      </div>
    );
  return <Form claim={claim} startWith={startWith} seen={seen} initial={loaded.draft} note={loaded.note} onClose={onClose} onOpenEntry={onOpenEntry} />;
}

const GO = "rounded-sm text-left underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";
const ERR = "text-xs text-destructive";
const TEXT: Record<GateProblem["code"], string> = {
  no_items: "Tick at least one item.",
  no_reason: "Type a reason for this item.",
  no_provision: "Choose a policy provision, then add the quote.",
  quote_not_in_policy: "This quote is not in the policy text. Select words in the provision.",
  no_application: "Say how the provision applies.",
  not_confirmed: "Confirm that the provision fits.",
  no_notice: "Add the review notice.",
  notice_not_filled: "Fill in the empty field in brackets.",
  no_time_limit: "Add the time limit to sue.",
  time_limit_not_filled: "Fill in the last day to sue.",
};

function Form({ claim, startWith, seen, initial, note, onClose, onOpenEntry }: { claim: ClaimFile; startWith: string; seen: Seen; initial: Draft; note: string | null; onClose: () => void; onOpenEntry: (entryId: string) => void }) {
  const router = useRouter();
  const uid = useId();
  const [sections, setSections] = useState(initial.sections);
  const [included, setIncluded] = useState(() => new Set([startWith]));
  const [notice, setNotice] = useState(initial.reviewNotice);
  const [limit, setLimit] = useState(initial.timeLimit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [tried, setTried] = useState(false);
  const quoteBox = useRef<Record<string, HTMLElement | null>>({});
  const [start] = useState(() => JSON.stringify([initial.sections, [...included], initial.reviewNotice, initial.timeLimit]));

  const draft: Draft = { claimId: claim.id, sections: sections.filter((s) => included.has(s.itemId)), reviewNotice: notice, timeLimit: limit };
  const problems = checkDraft(draft, claim);
  const blocked = problems.length > 0;
  const showing = (fid: string) => tried || touched.has(fid);
  const touch = (fid: string) => setTouched((t) => (t.has(fid) ? t : new Set(t).add(fid)));
  // The id of the field a problem is about, so the list below can take the person there.
  const fieldOf = (p: GateProblem, provisionChosen: boolean) => {
    const base = p.itemId ? `${uid}-${p.itemId}` : uid;
    switch (p.code) {
      case "no_reason": return `${base}-reason`;
      case "no_provision": return provisionChosen ? `${base}-quote` : `${base}-prov`;
      case "quote_not_in_policy": return `${base}-quote`;
      case "no_application": return `${base}-app`;
      case "not_confirmed": return `${base}-fits`;
      case "no_notice": case "notice_not_filled": return `${uid}-notice`;
      case "no_time_limit": case "time_limit_not_filled": return `${uid}-limit`;
      default: return null;
    }
  };
  const fieldFor = (p: GateProblem) => fieldOf(p, !!sections.find((x) => x.itemId === p.itemId)?.provisionId);
  const goTo = (fid: string | null) => {
    const el = fid ? document.getElementById(fid) : null;
    el?.scrollIntoView({ block: "center", behavior: "instant" });
    el?.focus();
  };
  /** The short message under one field, shown after the person has left it or tried to approve. */
  const err = (fid: string) => {
    const hit = showing(fid) ? problems.find((p) => fieldFor(p) === fid) : undefined;
    return hit ? TEXT[hit.code] : null;
  };
  /** Props that tie a field to its message. */
  const bad = (fid: string) => ({ "aria-invalid": err(fid) !== null || undefined, "aria-describedby": err(fid) ? `${fid}-err` : undefined, onBlur: () => touch(fid) });
  const fieldError = (fid: string) => (err(fid) ? <p id={`${fid}-err`} className={ERR}>{err(fid)}</p> : null);
  const dirty = JSON.stringify([sections, [...included], notice, limit]) !== start;

  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const patch = (itemId: string, p: Partial<DraftSection>) => setSections((all) => all.map((s) => (s.itemId === itemId ? { ...s, ...p } : s)));
  const toggle = (itemId: string, on: boolean) =>
    setIncluded((cur) => {
      const next = new Set(cur);
      if (on) next.add(itemId);
      else next.delete(itemId);
      return next;
    });

  function editReason(s: DraftSection, text: string) {
    const o = initial.sections.find((x) => x.itemId === s.itemId);
    patch(s.itemId, { reason: text, reasonSource: !text.trim() ? null : o && text === o.reason ? o.reasonSource : "supervisor" });
  }
  // A changed quote or provision needs a new check by the person.
  const changeQuote = (itemId: string, provisionQuote: string) => patch(itemId, { provisionQuote, provisionFits: false });

  function takeSelection(itemId: string) {
    const sel = window.getSelection();
    const box = quoteBox.current[itemId];
    const text = sel?.toString().trim();
    if (text && box && box.contains(sel!.anchorNode) && box.contains(sel!.focusNode)) changeQuote(itemId, text);
    else toast.message("Select words in the provision text first.");
  }

  // The button stays focusable while the letter is blocked, so its description can be read. A click then shows what is missing.
  function tryApprove() {
    if (busy) return;
    if (!blocked) return void approve();
    setTried(true);
    goTo(fieldFor(problems[0]));
  }

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/decisions", { claimId: claim.id, itemIds: draft.sections.map((s) => s.itemId), ...seen, action: "approve_letter", note: "", draft });
      toast.success("Letter approved and recorded. Nothing was sent.");
      router.refresh();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The letter was not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <h3 ref={heading} tabIndex={-1} className="text-base font-semibold outline-none">Write the letter</h3>
        <Button variant="ghost" size="sm" onClick={() => (dirty ? setLeaving(true) : onClose())}>
          Back
        </Button>
      </div>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}

      <ul className="divide-y divide-border border-y">
        {sections.map((s) => {
          const on = included.has(s.itemId);
          const id = `${uid}-${s.itemId}`;
          const provision = claim.policy.provisions.find((p) => p.id === s.provisionId);
          return (
            <li key={s.itemId} className="flex flex-col gap-3 py-4">
              <div className="flex items-center gap-2">
                <Checkbox id={`${id}-in`} checked={on} onCheckedChange={(v) => toggle(s.itemId, v)} />
                <Label htmlFor={`${id}-in`} className="font-medium">
                  {s.itemName}
                </Label>
              </div>
              {on && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${id}-reason`}>Reason</Label>
                    <Textarea id={`${id}-reason`} rows={3} value={s.reason} onChange={(e) => editReason(s, e.target.value)} {...bad(`${id}-reason`)} />
                    {fieldError(`${id}-reason`)}
                    <p className="text-xs text-muted-foreground">
                      {s.reasonSource === null ? (
                        "No entry gives a reason. Type one."
                      ) : s.reasonSource === "supervisor" ? (
                        "Typed by you"
                      ) : (
                        <>
                          From entry{" "}
                          <button type="button" className="rounded-sm text-link underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => onOpenEntry(s.reasonSource!)}>
                            {s.reasonSource}
                          </button>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${id}-prov`}>Policy provision</Label>
                    <SelectBox id={`${id}-prov`} className="w-full" {...bad(`${id}-prov`)} value={s.provisionId ?? ""} onChange={(e) => patch(s.itemId, { provisionId: e.target.value || null, provisionQuote: "", application: "", provisionFits: false })}>
                      <option value="">Choose a provision</option>
                      {claim.policy.provisions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.section}, {p.title}
                        </option>
                      ))}
                    </SelectBox>
                    {fieldError(`${id}-prov`)}
                  </div>
                  {provision && (
                    <div className="flex flex-col gap-2">
                      <p ref={(el) => void (quoteBox.current[s.itemId] = el)} className="rounded-lg bg-sand px-3.5 py-2.5 font-serif text-base leading-relaxed">
                        {provision.text}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" size="sm" onMouseDown={(e) => e.preventDefault()} onClick={() => takeSelection(s.itemId)}>
                          Use selected words
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => changeQuote(s.itemId, provision.text)}>
                          Use the whole provision
                        </Button>
                      </div>
                      <Label htmlFor={`${id}-quote`}>Quote, word for word</Label>
                      <Textarea id={`${id}-quote`} rows={2} value={s.provisionQuote} onChange={(e) => changeQuote(s.itemId, e.target.value)} {...bad(`${id}-quote`)} />
                      {fieldError(`${id}-quote`)}
                      <Label htmlFor={`${id}-app`}>How it applies</Label>
                      <Textarea id={`${id}-app`} rows={2} value={s.application} onChange={(e) => patch(s.itemId, { application: e.target.value })} {...bad(`${id}-app`)} />
                      {fieldError(`${id}-app`)}
                      <div className="flex items-center gap-2">
                        <Checkbox id={`${id}-fits`} checked={s.provisionFits} onCheckedChange={(v) => patch(s.itemId, { provisionFits: v })} aria-describedby={err(`${id}-fits`) ? `${id}-fits-err` : undefined} />
                        <Label htmlFor={`${id}-fits`}>This provision fits</Label>
                      </div>
                      {fieldError(`${id}-fits`)}
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${uid}-notice`}>Review notice</Label>
        <Textarea id={`${uid}-notice`} rows={2} value={notice} onChange={(e) => setNotice(e.target.value)} {...bad(`${uid}-notice`)} />
        {fieldError(`${uid}-notice`)}
        <p className="text-xs text-muted-foreground">Tells the policyholder that they can ask the state to review the decision.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${uid}-limit`}>Time limit to sue</Label>
        <Textarea id={`${uid}-limit`} rows={2} value={limit} onChange={(e) => setLimit(e.target.value)} {...bad(`${uid}-limit`)} />
        {fieldError(`${uid}-limit`)}
        <p className="text-xs text-muted-foreground">Take the date from the policy and the law. Lacuna does not guess it.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <h4 className="text-sm font-medium">Preview</h4>
        <div className="rounded-xl bg-muted p-3 sm:p-5">
          <article className="mx-auto paper max-w-prose rounded-md bg-card px-6 py-7 shadow-(--shadow-sheet) sm:px-9">
            <p className="border-b pb-3 text-xs text-muted-foreground tabular-nums">Claim {claim.id}. {claim.title}</p>
            <div className="mt-5 font-serif text-base leading-relaxed whitespace-pre-wrap">{renderLetter(draft, claim) || "The letter is empty."}</div>
          </article>
        </div>
      </div>

      {blocked && (
        <div id={`${uid}-problems`} className="text-sm">
          <p className="font-medium">To approve this letter, fix {problems.length === 1 ? "this" : "these"}:</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {problems.map((p, i) => (
              <li key={i}>
                <button type="button" className={GO} onClick={() => (setTried(true), goTo(fieldFor(p)))}>
                  {p.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button size="lg" className="w-fit aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={blocked || busy} aria-describedby={blocked ? `${uid}-problems` : undefined} onClick={tryApprove}>
          {busy && <Spinner />}
          {ACTION_LABEL.approve_letter}
        </Button>
        <p className="text-xs text-muted-foreground">This prototype records the letter. It sends nothing.</p>
      </div>

      <AlertDialog open={leaving} onOpenChange={setLeaving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>The text you typed in this letter is not saved. If you leave, it is lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onClose}>
              Discard the text
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
