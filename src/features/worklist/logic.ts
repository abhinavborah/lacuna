import type { ClaimRecord } from "@/db/queries";
import { TRAYS, formatMoney, type Item, type Tray } from "@/contract";

export type Row = { item: Item; claim: ClaimRecord["file"] };
export type Filters = { q: string; status: string; state: string };

export const FLAG_LABEL: Record<Item["flags"][number], string> = {
  may_be_late: "May be late",
  ask_counsel: "Ask counsel",
  conflict: "Conflict",
};

export const PAGE_SIZE = 25;

export function rowsOf(claims: ClaimRecord[], tray: Tray): Row[] {
  return claims.flatMap((c) => c.items.filter((i) => i.tray === tray).map((item) => ({ item, claim: c.file })));
}

export function trayCounts(claims: ClaimRecord[]): Record<Tray, number> {
  const counts = Object.fromEntries(TRAYS.map((t) => [t, 0])) as Record<Tray, number>;
  for (const c of claims) for (const i of c.items) counts[i.tray]++;
  return counts;
}

/** Only claims with a run count as read. A claim nobody read is never counted as clean. */
export function summarize(claims: ClaimRecord[]) {
  const read = claims.filter((c) => c.run);
  const withRefusal = read.filter((c) => c.items.some((i) => i.tray === "needs_letter"));
  return {
    refusals: read.reduce((n, c) => n + c.items.filter((i) => i.tray === "needs_letter").length, 0),
    claimsWithRefusal: withRefusal.length,
    paidWithRefusal: withRefusal.filter((c) => c.file.status === "paid").length,
    read: read.length,
    total: claims.length,
    unread: claims.length - read.length,
  };
}

const isStop = (i: Item) => i.events.some((e) => e.kind === "stop");

/** Stops of housing payments first, then the most days. Items with no days come last. */
export function sortRows(rows: Row[]): Row[] {
  return [...rows].sort(
    (a, b) =>
      Number(isStop(b.item)) - Number(isStop(a.item)) ||
      (b.item.days ?? -1) - (a.item.days ?? -1) ||
      a.claim.id.localeCompare(b.claim.id) ||
      a.item.id.localeCompare(b.item.id),
  );
}

export function filterRows(rows: Row[], { q, status, state }: Filters): Row[] {
  const needle = q.trim().toLowerCase();
  return rows.filter(
    ({ item, claim }) =>
      (!status || claim.status === status) &&
      (!state || claim.state === state) &&
      (!needle || [item.name, item.whatHappened, claim.id, claim.title].some((s) => s.toLowerCase().includes(needle))),
  );
}

/** A cell that starts with = + - @ (or a control character) would run as a formula in a spreadsheet. */
export function csvCell(value: string | number | null): string {
  let s = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}

export function toCsv(rows: Row[]): string {
  const head = ["Item", "What happened", "Claim", "Title", "Claim status", "Open amount", "Days", "Flags"];
  const lines = rows.map(({ item, claim }) =>
    [item.name, item.whatHappened, claim.id, claim.title, claim.status, formatMoney(item.amountOpen), item.days, item.flags.map((f) => FLAG_LABEL[f]).join("; ")].map(csvCell),
  );
  return [head.map(csvCell), ...lines].map((l) => l.join(",")).join("\r\n");
}
