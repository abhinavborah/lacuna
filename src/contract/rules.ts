import type { Action, ClaimFile, Decision, Draft, Item, Tray } from "./types";

const TRAY_AFTER: Record<Action, Tray | null> = {
  approve_letter: "letter_sent",
  pay_instead: "closed",
  correct_claim: "closed",
  reject_row: "rejected",
  send_to_counsel: "counsel",
  send_to_fraud: "fraud",
  not_now: null,
};

/** The run gives the first tray. The latest decision on an item moves it. */
export function applyDecisions(items: Item[], decisions: Decision[]): Item[] {
  const sorted = [...decisions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return items.map((item) => {
    let tray = item.tray;
    for (const d of sorted) if (d.itemIds.includes(item.id)) tray = TRAY_AFTER[d.action] ?? tray;
    return { ...item, tray };
  });
}

export type GateProblem = { itemId: string | null; code: "no_items" | "no_reason" | "no_provision" | "quote_not_in_policy" | "not_confirmed" | "no_notice"; message: string };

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
    if (!s.provisionFits) add("not_confirmed", `${s.itemName}: confirm that the provision fits`);
  }
  if (!draft.reviewNotice.trim()) problems.push({ itemId: null, code: "no_notice", message: "The review notice is missing" });
  return problems;
}

export function renderLetter(draft: Draft, claim: ClaimFile): string {
  const parts = draft.sections.map((s) => {
    const p = claim.policy.provisions.find((x) => x.id === s.provisionId);
    const provision = p ? ` ${p.section}, ${p.title} says: "${s.provisionQuote.trim()}".` : "";
    return `We are not paying for this item: ${s.itemName}. ${s.reason.trim()}${provision}`;
  });
  return [...parts, draft.reviewNotice.trim()].filter(Boolean).join("\n\n");
}
