import { formatDate, formatMoney } from "./labels";
import type { Action, ClaimFile, Decision, Draft, Item, Tray } from "./types";

const TRAY_AFTER: Record<Action, Tray | null> = {
  approve_letter: "letter_sent",
  pay_instead: "closed",
  // The row stays until the file itself shows that it was corrected.
  correct_claim: null,
  reject_row: "rejected",
  send_to_counsel: "counsel",
  send_to_fraud: "fraud",
  not_now: null,
};

/** Every "no" in an item: refusals, stops and part payments, by entry. */
export const answersIn = (item: Item) => item.events.filter((e) => e.kind === "refusal" || e.kind === "stop" || e.kind === "part_payment").map((e) => `${e.entryId} ${e.kind}`);

/** The run gives the first tray. The latest decision on an item moves it, unless the item now holds a "no" that the person did not see. */
export function applyDecisions(items: Item[], decisions: Decision[]): Item[] {
  const sorted = [...decisions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return items.map((item) => {
    let tray = item.tray;
    const now = answersIn(item);
    for (const d of sorted) {
      const seen = d.seen.find((s) => s.itemId === item.id);
      if (seen && now.every((k) => seen.answers.includes(k))) tray = TRAY_AFTER[d.action] ?? tray;
    }
    return { ...item, tray };
  });
}

/** A person approved a letter here. The file itself holds none. */
export const approvedHere = (item: Item) => item.tray === "letter_sent" && !item.letterLinks.some((l) => l.namesReason);

/** What the letter may say about an item. It follows the file: stopped, paid in part, or refused. */
export function openingLine(item: Item): string {
  // The latest refusal or stop decides. An earlier stop that a later refusal replaced does not open the letter.
  const lastNo = item.events.findLast((e) => e.kind === "refusal" || e.kind === "stop");
  const stop = lastNo?.kind === "stop" ? lastNo : undefined;
  if (stop) return `We stopped paying for this item on ${formatDate(stop.date)}: ${item.name}.`;
  if (item.amountPaid && item.amountAsked !== null && item.amountOpen)
    return `We paid ${formatMoney(item.amountPaid)} of the ${formatMoney(item.amountAsked)} asked for this item: ${item.name}. We are not paying the other ${formatMoney(item.amountOpen)}.`;
  if (item.events.some((e) => e.kind === "part_payment")) return `We paid a part of this item: ${item.name}. We are not paying the rest.`;
  return `We are not paying for this item: ${item.name}.`;
}

const sentence = (s: string) => {
  const t = s.trim();
  return t && t[0].toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? "" : ".");
};

export type GateProblem = { itemId: string | null; code: "no_items" | "no_reason" | "no_provision" | "quote_not_in_policy" | "no_application" | "not_confirmed" | "no_notice" | "notice_not_filled" | "no_time_limit" | "time_limit_not_filled"; message: string };

const OPEN_FIELD = /\[[^\]]*\]/;

/** A letter can go out only when this returns no problems. The server runs it again. */
export function checkDraft(draft: Draft, claim: ClaimFile): GateProblem[] {
  const problems: GateProblem[] = [];
  if (draft.sections.length === 0) problems.push({ itemId: null, code: "no_items", message: "The letter covers no item" });
  for (const s of draft.sections) {
    const add = (code: GateProblem["code"], message: string) => problems.push({ itemId: s.itemId, code, message });
    if (!s.reason.trim()) add("no_reason", `${s.itemName}: the reason is missing`);
    const provision = claim.policy.provisions.find((p) => p.id === s.provisionId);
    if (!provision || !s.provisionQuote.trim()) add("no_provision", `${s.itemName}: choose a policy provision`);
    else if (!provision.text.includes(s.provisionQuote.trim())) add("quote_not_in_policy", `${s.itemName}: the quote is not in the policy`);
    if (!s.application.trim()) add("no_application", `${s.itemName}: say how the provision applies`);
    if (!s.provisionFits) add("not_confirmed", `${s.itemName}: confirm that the provision fits`);
  }
  if (!draft.reviewNotice.trim()) problems.push({ itemId: null, code: "no_notice", message: "The review notice is missing" });
  if (OPEN_FIELD.test(draft.reviewNotice)) problems.push({ itemId: null, code: "notice_not_filled", message: "The review notice still has an empty field in brackets" });
  if (!draft.timeLimit.trim()) problems.push({ itemId: null, code: "no_time_limit", message: "The time limit to sue is missing" });
  if (OPEN_FIELD.test(draft.timeLimit)) problems.push({ itemId: null, code: "time_limit_not_filled", message: "Fill in the last day to sue" });
  return problems;
}

export function renderLetter(draft: Draft, claim: ClaimFile): string {
  const parts = draft.sections.map((s) => {
    const p = claim.policy.provisions.find((x) => x.id === s.provisionId);
    const provision = p ? ` ${p.section}, ${p.title} says: "${s.provisionQuote.trim().replace(/\.$/, "")}."` : "";
    return [`${s.opening} ${sentence(s.reason)}${provision}`.trim(), sentence(s.application)].filter(Boolean).join(" ");
  });
  return [...parts, draft.reviewNotice.trim(), draft.timeLimit.trim()].filter(Boolean).join("\n\n");
}

/**
 * A new run can name an item in another way. An item that shares an answer (same entry, same kind) with an item of the
 * last run keeps the old id, so that earlier decisions still apply to it.
 */
export function keepIds(items: Item[], previous: Item[]): Item[] {
  const keys = (i: Item) => i.events.filter((e) => e.kind !== "request").map((e) => `${e.entryId} ${e.kind}`);
  const free = new Map(previous.map((p) => [p.id, new Set(keys(p))]));
  const taken = new Map<Item, string>();
  for (const i of items) {
    // One entry can refuse two things, so the same id or the most shared answers wins.
    const shared = [...free].map(([id, k]) => ({ id, n: keys(i).filter((x) => k.has(x)).length + (id === i.id ? 0.5 : 0) })).filter((x) => x.n >= 1);
    const best = shared.sort((a, b) => b.n - a.n)[0];
    if (best) {
      taken.set(i, best.id);
      free.delete(best.id);
    }
  }
  const used = new Set(taken.values());
  return items.map((i) => {
    let id = taken.get(i) ?? i.id;
    if (!taken.has(i)) for (let n = 2; used.has(id); n++) id = `${i.id}-${n}`;
    used.add(id);
    return { ...i, id };
  });
}
