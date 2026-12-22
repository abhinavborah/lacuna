import type { ClaimRecord } from "@/db/queries";
import { FLAG_LABEL, TRAYS, formatMoney, type Item, type Tray } from "@/contract";

export type Row = { item: Item; claim: ClaimRecord["file"] };
export type Filters = { q: string; status: string; state: string };

export const PAGE_SIZE = 6;
export const ROWS_COOKIE = "worklist-rows";
const MAX_PAGE_SIZE = 30;

/** Rows that fit the window below the banner and filters (about 445 px), at 66 px a row. Phones keep 6. */
export function pageSizeFor(width: number, height: number) {
  if (width < 768) return PAGE_SIZE;
  return Math.min(MAX_PAGE_SIZE, Math.max(PAGE_SIZE, Math.floor((height - 445) / 66)));
}

/** The page size from the cookie, or 6 when it is missing or not a sane number. */
export function readPageSize(value: string | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n >= PAGE_SIZE && n <= MAX_PAGE_SIZE ? n : PAGE_SIZE;
}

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

const COLUMN = {
  item: (r: Row) => r.item.name,
  amount: (r: Row) => r.item.amountOpen,
  days: (r: Row) => r.item.days,
};
export type SortColumn = keyof typeof COLUMN;

/** `sort` is a column, with "-" in front for descending. Empty values stay last both ways. Any other value gives the default order. */
export function sortRowsBy(rows: Row[], sort = ""): Row[] {
  const down = sort.startsWith("-");
  const key = down ? sort.slice(1) : sort;
  const base = sortRows(rows);
  if (!Object.hasOwn(COLUMN, key)) return base;
  const value = COLUMN[key as SortColumn];
  return base.sort((a, b) => {
    const x = value(a), y = value(b);
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    const order = typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y);
    return down ? -order : order;
  });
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
