import Image from "next/image";
import Link from "next/link";
import fire from "@/assets/turner-fire.webp";
import { InkShader } from "@/components/ink-shader";
import { FLAG_LABEL, TRAYS, TRAY_LABEL, formatMoney, type Item, type Tray } from "@/contract";
import type { ClaimRecord } from "@/db/queries";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { SelectBox } from "@/components/select-box";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ExportButton } from "./export-button";
import { RefusalSlips } from "./refusal-slips";
import { PAGE_SIZE, filterRows, rowsOf, sortRows, sortRowsBy, type SortColumn, summarize, toCsv, trayCounts } from "./logic";

export type Params = { view?: string; tab?: string; q?: string; status?: string; state?: string; sort?: string; page?: string };

const field = "h-8 rounded-lg border border-input bg-card shadow-xs px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function href(p: Params, change: Params) {
  const next = Object.entries({ ...p, ...change }).filter(([, v]) => v);
  return next.length ? `/worklist?${new URLSearchParams(next as [string, string][])}` : "/worklist";
}

const SLIPS = 6;

export function Summary({ claims }: { claims: ClaimRecord[] }) {
  const s = summarize(claims);
  const slips = sortRows(rowsOf(claims, "needs_letter")).flatMap(({ item, claim }) => {
    const quote = noOf(item);
    return quote ? [{ href: `/claims/${claim.id}?item=${encodeURIComponent(item.id)}`, quote, item: item.name, claim: claim.title, days: item.days }] : [];
  }).slice(0, SLIPS);
  return (
      <header className="grain relative isolate bg-ink m-2 overflow-hidden rounded-2xl text-white md:m-3">
        <InkShader className="absolute inset-0 -z-20" />
        <div aria-hidden className="absolute top-0 right-0 -z-10 h-44 w-full overflow-hidden mask-b-from-40% md:h-full md:w-[74%] md:mask-b-from-100% md:mask-l-from-50%">
          <Image src={fire} alt="" priority sizes="(min-width: 768px) 75vw, 100vw" className="drift size-full object-cover object-[40%_35%] md:object-[50%_38%]" />
        </div>
        <div className="flex flex-col justify-end px-5 pt-40 pb-6 rise md:min-h-56 md:max-w-[27rem] md:px-8 md:py-7">
          <h1 className="font-serif text-4xl leading-[1.08] font-medium text-balance md:text-[2.75rem]">
            {s.total === 0 ? "There are no claims yet" : s.read === 0 ? "No claim is read yet" : `${s.refusals} ${s.refusals === 1 ? "refusal" : "refusals"} never got a letter`}
          </h1>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-pretty text-white/85">
            {s.total === 0
              ? "Add a claim to start."
              : s.read === 0
                ? "Open a claim and run it."
                : `They sit in ${s.claimsWithRefusal} of ${s.read} claims read, and ${s.paidWithRefusal} of those ${s.paidWithRefusal === 1 ? "is" : "are"} marked paid. All claims here are synthetic.`}
          </p>
          {slips[0] && (
            <Link href={slips[0].href} className="group/go mt-5 inline-flex h-9 w-fit items-center gap-2 rounded-lg bg-white/95 px-3.5 text-sm font-medium text-foreground shadow-md transition-colors outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-white/60">
              Open the first one <ArrowRight aria-hidden className="size-4 transition-transform duration-200 ease-out group-hover/go:translate-x-1" />
            </Link>
          )}
        </div>
        {slips.length > 0 && (
          <div className="absolute inset-y-0 right-20 hidden items-center lg:flex">
            <RefusalSlips slips={slips} />
          </div>
        )}
      </header>
  );
}

/** The words in the file that say no. */
export const noOf = (i: Item) => (i.events.findLast((e) => e.kind === "refusal" || e.kind === "stop") ?? i.events.findLast((e) => e.kind === "part_payment") ?? i.events.at(-1))?.quote;

function ViewLinks({ p }: { p: Params }) {
  const claimsView = p.view === "claims";
  return (
    <nav aria-label="View" className="flex w-fit shrink-0 gap-0.5 rounded-lg bg-secondary p-0.5">
      {[
        { label: "Items", on: !claimsView, to: href({}, {}) },
        { label: "Claims", on: claimsView, to: href({}, { view: "claims" }) },
      ].map((v) => (
        <Link key={v.label} href={v.to} aria-current={v.on ? "page" : undefined} className={cn("rounded-md px-3 py-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", v.on ? "bg-card shadow-xs" : "text-muted-foreground hover:text-foreground")}>
          {v.label}
        </Link>
      ))}
    </nav>
  );
}

export function WorklistView({ claims, p }: { claims: ClaimRecord[]; p: Params }) {
  const claimsView = p.view === "claims";
  return (
    <div className="space-y-5 pb-5">
      <Summary claims={claims} />
      {claimsView ? <ClaimsTable claims={claims} p={p} /> : <ItemsTable claims={claims} p={p} />}
    </div>
  );
}

function ItemsTable({ claims, p }: { claims: ClaimRecord[]; p: Params }) {
  const tray: Tray = TRAYS.find((t) => t === p.tab) ?? "needs_letter";
  const counts = trayCounts(claims);
  const q = p.q ?? "", status = p.status ?? "", state = p.state ?? "";
  const all = sortRowsBy(filterRows(rowsOf(claims, tray), { q, status, state }), p.sort);
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(p.page) || 1), pages);
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const states = [...new Set(claims.map((c) => c.file.state))].sort();
  const fresh = Object.keys(p).length === 0; // rows arrive once, not after each sort or page change
  const base: Params = { tab: tray === "needs_letter" ? undefined : tray, q, status, state, sort: p.sort };

  return (
    <section aria-label="Items" className="space-y-4">
      <div className="mx-4 flex flex-col-reverse gap-x-6 gap-y-4 md:mx-8 md:flex-row md:items-start md:justify-between">
      <nav aria-label="Trays" className="flex min-w-0 flex-1 gap-6 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none]">
        {TRAYS.filter((t) => t === "needs_letter" || counts[t] > 0 || t === tray).map((t) => (
          <Link key={t} data-tour={t === "cannot_tell" ? "trays" : undefined} href={href({ ...base, tab: undefined, page: undefined }, { tab: t === "needs_letter" ? undefined : t })} aria-current={t === tray ? "page" : undefined} className={cn("relative flex shrink-0 items-center gap-2 pb-3 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-primary after:transition-transform after:duration-300 after:ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50", t === tray ? "after:scale-x-100" : "text-muted-foreground after:scale-x-0 hover:text-foreground")}>
            {TRAY_LABEL[t]} <span className="text-xs tabular-nums text-muted-foreground">{counts[t]}</span>
          </Link>
        ))}
      </nav>
        <ViewLinks p={p} />
      </div>

      <form method="get" action="/worklist" role="search" className="flex flex-wrap items-center gap-2 px-4 md:px-8">
        {base.tab && <input type="hidden" name="tab" value={base.tab} />}
        {p.sort && <input type="hidden" name="sort" value={p.sort} />}
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <input type="search" name="q" defaultValue={q} aria-label="Search items and claims" placeholder="Search items and claims" className={cn(field, "w-full pl-8")} />
        </div>
        <SelectBox submit name="status" defaultValue={status} aria-label="Claim status">
          <option value="">Any claim status</option>
          <option value="open">Open</option>
          <option value="paid">Paid</option>
          <option value="closed">Closed</option>
        </SelectBox>
        <SelectBox submit name="state" defaultValue={state} aria-label="State">
          <option value="">Any state</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectBox>
        <button type="submit" className="sr-only">Search</button>
        {(q || status || state) && <Link href={href({}, { tab: base.tab, sort: p.sort })} className={buttonVariants({ variant: "ghost" })}>Clear</Link>}
        <div className="ml-auto"><ExportButton csv={toCsv(all)} disabled={all.length === 0} /></div>
      </form>

      {all.length === 0 ? (
        <p className="px-4 text-muted-foreground md:px-8">{counts[tray] === 0 ? `Nothing is in "${TRAY_LABEL[tray]}".` : "No item matches these filters."}</p>
      ) : (
        <>
          <div className="mx-4 overflow-hidden rounded-xl border bg-card md:mx-8">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortHead column="item" base={base} className="pl-4">Item</SortHead>
                  <TableHead>In the file</TableHead>
                  <SortHead column="amount" base={base} className="hidden text-right md:table-cell">Open amount</SortHead>
                  <SortHead column="days" base={base} className="pr-4 text-right">Days open</SortHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ item, claim }, i) => (
                  <TableRow key={`${claim.id}/${item.id}`} data-tour={i === 0 ? "rows" : undefined} className={cn("group/row relative", fresh && "rise")} style={{ "--i": i } as React.CSSProperties}>
                    <TableCell className="w-[36%] max-w-28 min-w-28 pl-4 md:max-w-80 md:min-w-52 whitespace-normal">
                      <Link href={`/claims/${claim.id}?item=${encodeURIComponent(item.id)}`} className="inline-flex items-center gap-1.5 text-[15px] font-semibold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset">
                        {item.name}
                        <ArrowRight aria-hidden className="size-3.5 -translate-x-1.5 opacity-0 transition duration-200 ease-out group-hover/row:translate-x-0 group-hover/row:opacity-60" />
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground" title={`${claim.title}, ${claim.id}, ${claim.status}`}>{claim.title}</span>
                    </TableCell>
                    <TableCell className="max-w-110 min-w-32 md:min-w-64 whitespace-normal">
                      {noOf(item) && <span className="line-clamp-2 font-serif text-[17px] md:line-clamp-1 leading-snug">&ldquo;{noOf(item)}&rdquo;</span>}
                      <span className="block text-xs text-muted-foreground">{item.whatHappened}</span>
                    </TableCell>
                    <TableCell className="hidden text-right text-[15px] tabular-nums md:table-cell">{item.amountOpen === null ? <span className="text-xs text-muted-foreground">Not stated</span> : formatMoney(item.amountOpen)}</TableCell>
                    <TableCell className="pr-4 text-right text-[15px] tabular-nums">
                      {item.days === null ? <span className="text-xs text-muted-foreground">Not stated</span> : item.days}
                      {item.flags.includes("may_be_late") && <span className="block text-xs text-amber-ink">{FLAG_LABEL.may_be_late}</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 text-sm text-muted-foreground md:px-8">
            <p className="tabular-nums" aria-live="polite">
              {(page - 1) * PAGE_SIZE + 1} to {(page - 1) * PAGE_SIZE + rows.length} of {all.length}
            </p>
            {pages > 1 && (
              <nav aria-label="Pages" className="flex items-center gap-2">
                <PageLink rel="prev" label="Previous page" to={page > 1 ? href(base, { page: String(page - 1) }) : null}><ChevronLeft /></PageLink>
                <span className="tabular-nums">Page {page} of {pages}</span>
                <PageLink rel="next" label="Next page" to={page < pages ? href(base, { page: String(page + 1) }) : null}><ChevronRight /></PageLink>
              </nav>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** First click: A to Z, or the largest number first. Second click: the other way. Third click: the default order. */
function SortHead({ column, base, className, children }: { column: SortColumn; base: Params; className?: string; children: React.ReactNode }) {
  const steps = column === "item" ? [column, `-${column}`] : [`-${column}`, column];
  const at = steps.indexOf(base.sort ?? "");
  const now = at < 0 ? undefined : steps[at].startsWith("-") ? "descending" : "ascending";
  const Icon = now === "ascending" ? ArrowUp : now === "descending" ? ArrowDown : ArrowUpDown;
  return (
    <TableHead aria-sort={now} className={className}>
      <Link href={href(base, { sort: steps[at + 1] })} scroll={false} className={cn("-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", now && "text-foreground")}>
        {children}
        <Icon aria-hidden className={cn("size-3.5", !now && "opacity-50")} />
      </Link>
    </TableHead>
  );
}

/** Scroll stays where it is, so the table does not jump. */
function PageLink({ to, rel, label, children }: { to: string | null; rel: string; label: string; children: React.ReactNode }) {
  const look = buttonVariants({ variant: "outline", size: "icon" });
  return to ? <Link href={to} rel={rel} scroll={false} aria-label={label} className={look}>{children}</Link> : <span aria-hidden className={cn(look, "opacity-40")}>{children}</span>;
}

function ClaimsTable({ claims, p }: { claims: ClaimRecord[]; p: Params }) {
  const counts = trayCounts(claims);
  const trays = TRAYS.filter((t) => t === "needs_letter" || counts[t] > 0);
  return (
    <section aria-label="Claims" className="space-y-4 px-4 md:px-8">
      <div className="flex md:justify-end"><ViewLinks p={p} /></div>
      {claims.length === 0 ? (
        <p className="text-muted-foreground">There are no claims yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Claim</TableHead>
                {trays.map((t) => <TableHead key={t} className="text-right last:pr-4">{TRAY_LABEL[t]}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {claims.map(({ file, run, items }) => (
                <TableRow key={file.id}>
                  <TableCell className="min-w-56 pl-4 whitespace-normal">
                    <Link href={`/claims/${file.id}`} className="rounded-sm text-[15px] font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{file.title}</Link>
                    <span className="block text-xs text-muted-foreground tabular-nums">{file.id}, {file.state}, {file.status}, {file.entries.length} entries</span>
                  </TableCell>
                  {run ? (
                    trays.map((t) => {
                      const n = items.filter((i) => i.tray === t).length;
                      return <TableCell key={t} className={cn("text-right text-[15px] tabular-nums last:pr-4", n === 0 ? "text-muted-foreground" : t === "needs_letter" && "font-semibold text-amber-ink")}>{n}</TableCell>;
                    })
                  ) : (
                    <TableCell colSpan={trays.length} className="pr-4 text-right text-muted-foreground">Not read yet</TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
