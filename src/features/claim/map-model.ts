import { TRAYS, type ClaimEvent, type Item, type LetterLink, type Tray } from "@/contract";

export const KIND_LABEL: Record<ClaimEvent["kind"], string> = {
  request: "Request",
  refusal: "Refusal",
  stop: "Stop",
  part_payment: "Part payment",
  payment: "Payment",
  approval: "Approval",
  withdrawal: "Withdrawal",
  pending: "Pending",
};

export const requestsOf = (item: Item): ClaimEvent[] => item.events.filter((e) => e.kind === "request");
export const answersOf = (item: Item): ClaimEvent[] => item.events.filter((e) => e.kind !== "request");
export const lettersOf = (item: Item): LetterLink[] => item.letterLinks;

/** An item that needs a letter and has none, whatever its events are (refusal, stop or part payment). The only amber. */
export const hasLetterGap = (item: Item) => item.tray === "needs_letter" && item.letterLinks.length === 0;

/** Every claim entry that the item rests on. */
export function entryIdsOf(item: Item): Set<string> {
  const ids = new Set<string>([...item.events.map((e) => e.entryId), ...item.letterLinks.map((l) => l.entryId)]);
  if (item.reason) ids.add(item.reason.entryId);
  return ids;
}

/** Needs a letter first, then the other trays in their fixed order. Empty trays are left out. */
export function groupItems(items: Item[]): { tray: Tray; items: Item[] }[] {
  return TRAYS.map((tray) => ({ tray, items: items.filter((i) => i.tray === tray) })).filter((g) => g.items.length > 0);
}

/** E2 before E10. Same date: lower number first. */
export const byTime = (a: { id: string; date: string }, b: { id: string; date: string }) =>
  a.date.localeCompare(b.date) || Number(a.id.slice(1)) - Number(b.id.slice(1));

export function matchesQuery(e: { id: string; date: string; kind: string; author: string; text: string }, q: string) {
  const needle = q.trim().toLowerCase();
  return !needle || `${e.id} ${e.date} ${e.kind} ${e.author} ${e.text}`.toLowerCase().includes(needle);
}

/** Finds the quote in the text. Null when it is not there. */
export function splitQuote(text: string, quote: string | null): [string, string, string] | null {
  const at = quote ? text.indexOf(quote) : -1;
  return quote && at >= 0 ? [text.slice(0, at), quote, text.slice(at + quote.length)] : null;
}
