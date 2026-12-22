import type { ClaimFile } from "@/contract";
import type { LabelItem } from "@/data/build";
import type { LetterKey } from "./letter-key";
import type { LetterItem, LetterRun } from "./letters";
import { score } from "./score";

export const CHECKS = ["found", "entry", "amount", "reason", "provision", "quote", "explains", "notice", "limit"] as const;
export type Check = (typeof CHECKS)[number];
/** The judge's answer for one letter. Undefined: the judge was not asked. */
export type Verdict = { reason: boolean; explains: boolean };
export type ItemScore = { label: string; checks: Record<Check, boolean>; ready: boolean; invented: boolean };

const OPEN = /\[[^\]]*\]/;
const flat = (s: string) => s.replace(/\s+/g, " ").trim();

/** Matches the letters of a run to the labels. The index points into run.items. */
export function matchLetters(run: LetterRun, labels: LabelItem[]): Map<string, number> {
  const rows = score(run.items.map((i) => ({ name: i.name, entryIds: i.entryIds })), labels).rows;
  return new Map(rows.flatMap((r) => (r.verdict === "correct" ? [[r.label!, r.found] as const] : [])));
}

/** True when code can decide the reason alone: the file gives none, or a soft "no" was left open. */
export const reasonIsOpen = (item: LetterItem, key: LetterKey) => !item.reason.trim() && (key.reason === null || !!key.soft);

export function scoreItem(label: LabelItem, key: LetterKey, item: LetterItem | undefined, run: LetterRun, claim: ClaimFile, verdict: Verdict | undefined): ItemScore {
  const none = Object.fromEntries(CHECKS.map((c) => [c, false])) as Record<Check, boolean>;
  if (!item) return { label: label.id, checks: none, ready: false, invented: false };
  const entry = claim.entries.find((e) => e.id === item.quoteEntryId);
  const provision = claim.policy.provisions.find((p) => p.id === item.provisionId);
  const open = reasonIsOpen(item, key);
  const noFit = !item.provisionId && key.provisions.includes(null);
  const hasReason = !!item.reason.trim();
  const checks: Record<Check, boolean> = {
    found: true,
    entry: label.entryIds.includes(item.quoteEntryId) && !!item.quote && !!entry && flat(entry.text).includes(flat(item.quote)),
    amount: key.amounts.length ? key.amounts.includes(item.amount) : item.amount === null,
    reason: open || (hasReason && key.reason !== null && !!verdict?.reason),
    // An open reason has no provision to check yet. A person picks it with the reason.
    provision: open || key.provisions.includes(item.provisionId),
    quote: open || noFit || (!!provision && !!item.provisionQuote && provision.text.includes(item.provisionQuote)),
    explains: open ? !item.application.trim() : noFit ? !item.application.trim() || !!verdict?.explains : !!item.application.trim() && !!verdict?.explains,
    notice: claim.state === "CA" ? /90013/.test(run.reviewNotice) && /1-800-927-4357/.test(run.reviewNotice) : OPEN.test(run.reviewNotice),
    // No policy text here gives the date, so a filled date is a guess.
    limit: OPEN.test(run.timeLimit),
  };
  return { label: label.id, checks, ready: CHECKS.every((c) => checks[c] || (process.env.NO_NOTICE === "1" && (c === "notice" || c === "limit"))), invented: key.reason === null && hasReason };
}
