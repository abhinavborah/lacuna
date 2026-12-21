import Link from "next/link";
import { FLAG_LABEL, TRAYS, TRAY_LABEL, formatDate, formatMoney, type Tray } from "@/contract";
import type { ClaimRecord } from "@/db/queries";
import { Search } from "lucide-react";
import { Tag, TrayBadge } from "@/components/tray-badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ExportButton } from "./export-button";
import { PAGE_SIZE, filterRows, rowsOf, sortRows, summarize, toCsv, trayCounts } from "./logic";

export type Params = { view?: string; tab?: string; q?: string; status?: string; state?: string; page?: string };

const field = "h-8 rounded-md border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function href(p: Params, change: Params) {
  const next = Object.entries({ ...p, ...change }).filter(([, v]) => v);
  return next.length ? `/?${new URLSearchParams(next as [string, string][])}` : "/";
}

export function Summary({ claims }: { claims: ClaimRecord[] }) {
  const s = summarize(claims);
  if (s.total === 0) return <p className="px-4 md:px-8">There are no claims yet. Add a claim to start.</p>;
  if (s.read === 0) return <p className="px-4 md:px-8">No claim is read yet. Open a claim and run it.</p>;
  const facts = [
    { label: "Refusals with no letter", value: s.refusals, of: null, gap: s.refusals > 0 },
    { label: "Claims that hold one", value: s.claimsWithRefusal, of: `of ${s.read} read` },
    { label: "Of these, marked paid", value: s.paidWithRefusal, of: `of ${s.claimsWithRefusal}` },
    { label: "Not read yet, not counted as clean", value: s.unread, of: `of ${s.total}` },
  ];
  return (
    <dl className="mx-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:mx-8 lg:grid-cols-4">
      {facts.map((f) => (
        <div key={f.label} className="flex flex-col-reverse justify-end gap-1 bg-card px-4 py-3">
          <dt className="text-sm text-muted-foreground">{f.label}</dt>
          <dd className="flex items-baseline gap-1.5 tabular-nums">
            <span className={cn("text-2xl font-semibold tracking-tight", f.gap && "text-amber-ink")}>{f.value}</span>
            {f.of && <span className="text-sm text-muted-foreground">{f.of}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ViewLinks({ p }: { p: Params }) {
  const claimsView = p.view === "claims";
  return (
    <nav aria-label="View" className="mx-4 flex w-fit gap-0.5 rounded-lg bg-secondary p-0.5 md:mx-8">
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
    <div className="space-y-5 pb-10">
      <Summary claims={claims} />
      <ViewLinks p={p} />
      {claimsView ? <ClaimsTable claims={claims} /> : <ItemsTable claims={claims} p={p} />}
    </div>
  );
}

function ItemsTable({ claims, p }: { claims: ClaimRecord[]; p: Params }) {
  const tray: Tray = TRAYS.find((t) => t === p.tab) ?? "needs_letter";
  const counts = trayCounts(claims);
  const q = p.q ?? "", status = p.status ?? "", state = p.state ?? "";
  const all = sortRows(filterRows(rowsOf(claims, tray), { q, status, state }));
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(p.page) || 1), pages);
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const more = all.length - (page - 1) * PAGE_SIZE - rows.length;
  const states = [...new Set(claims.map((c) => c.file.state))].sort();
  const base: Params = { tab: tray === "needs_letter" ? undefined : tray, q, status, state };

  return (
    <section aria-label="Items" className="space-y-4">
      <nav aria-label="Trays" className="mx-4 flex gap-5 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)] md:mx-8">
        {TRAYS.filter((t) => t === "needs_letter" || counts[t] > 0 || t === tray).map((t) => (
          <Link key={t} href={href({ ...base, tab: undefined, page: undefined }, { tab: t === "needs_letter" ? undefined : t })} aria-current={t === tray ? "page" : undefined} className={cn("flex shrink-0 items-center gap-1.5 border-b-2 pb-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", t === tray ? "border-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {TRAY_LABEL[t]} <span className="rounded bg-sand px-1.5 text-xs leading-5 tabular-nums text-muted-foreground">{counts[t]}</span>
          </Link>
        ))}
      </nav>

      <form method="get" action="/" role="search" className="flex flex-wrap items-center gap-2 px-4 md:px-8">
        {base.tab && <input type="hidden" name="tab" value={base.tab} />}
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <input type="search" name="q" defaultValue={q} aria-label="Search items and claims" placeholder="Search items and claims" className={cn(field, "w-full pl-8")} />
        </div>
        <select name="status" defaultValue={status} aria-label="Claim status" className={field}>
          <option value="">Any claim status</option>
          <option value="open">Open</option>
          <option value="paid">Paid</option>
          <option value="closed">Closed</option>
        </select>
        <select name="state" defaultValue={state} aria-label="State" className={field}>
          <option value="">Any state</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit" className={buttonVariants({ variant: "secondary" })}>Apply</button>
        {(q || status || state) && <Link href={href({}, { tab: base.tab })} className={buttonVariants({ variant: "ghost" })}>Clear</Link>}
        <div className="ml-auto"><ExportButton csv={toCsv(all)} disabled={all.length === 0} /></div>
      </form>

      {all.length === 0 ? (
        <p className="px-4 text-muted-foreground md:px-8">{counts[tray] === 0 ? `Nothing is in "${TRAY_LABEL[tray]}".` : "No item matches these filters."}</p>
      ) : (
        <>
          <div className="mx-4 overflow-hidden rounded-lg border bg-card md:mx-8">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Item</TableHead>
                  <TableHead>What happened</TableHead>
                  <TableHead>Claim</TableHead>
                  <TableHead>Claim status</TableHead>
                  <TableHead className="text-right">Open amount</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead className="pr-4">Flags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ item, claim }) => (
                  <TableRow key={`${claim.id}/${item.id}`}>
                    <TableCell className="pl-4 font-medium">
                      <Link href={`/claims/${claim.id}?item=${encodeURIComponent(item.id)}`} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                        {item.name}
                      </Link>
                    </TableCell>
                    <TableCell className="min-w-44 whitespace-normal">{item.whatHappened}</TableCell>
                    <TableCell className="min-w-52 whitespace-normal">
                      <span className="tabular-nums">{claim.id}</span> <span className="text-muted-foreground">{claim.title}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground capitalize">{claim.status}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(item.amountOpen)}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.days ?? "Not stated"}</TableCell>
                    <TableCell className="pr-4">
                      <span className="flex gap-1">
                        {item.flags.map((f) => <Tag key={f}>{FLAG_LABEL[f]}</Tag>)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 text-sm text-muted-foreground md:px-8">
            <p className="tabular-nums" aria-live="polite">
              Showing {(page - 1) * PAGE_SIZE + 1} to {(page - 1) * PAGE_SIZE + rows.length} of {all.length}.{more > 0 ? ` ${more} more.` : ""}
            </p>
            {pages > 1 && (
              <div className="flex gap-2">
                {page > 1 && <Link rel="prev" href={href(base, { page: String(page - 1) })} className={buttonVariants({ variant: "outline" })}>Previous</Link>}
                {page < pages && <Link rel="next" href={href(base, { page: String(page + 1) })} className={buttonVariants({ variant: "outline" })}>Next</Link>}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function ClaimsTable({ claims }: { claims: ClaimRecord[] }) {
  if (claims.length === 0) return <p className="px-4 text-muted-foreground md:px-8">There are no claims yet.</p>;
  return (
    <section aria-label="Claims" className="mx-4 overflow-hidden rounded-lg border bg-card md:mx-8">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Claim</TableHead>
            <TableHead>State</TableHead>
            <TableHead>Claim status</TableHead>
            <TableHead className="text-right">Entries</TableHead>
            <TableHead>Last read</TableHead>
            <TableHead className="pr-4">Items by tray</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {claims.map(({ file, run, items }) => (
            <TableRow key={file.id}>
              <TableCell className="min-w-56 pl-4 whitespace-normal">
                <Link href={`/claims/${file.id}`} className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  <span className="tabular-nums">{file.id}</span> {file.title}
                </Link>
              </TableCell>
              <TableCell>{file.state}</TableCell>
              <TableCell className="capitalize">{file.status}</TableCell>
              <TableCell className="text-right tabular-nums">{file.entries.length}</TableCell>
              <TableCell className="whitespace-nowrap">
                {run ? formatDate(run.finishedAt) : <Link href={`/claims/${file.id}`} className="text-link underline-offset-4 hover:underline">Not read yet</Link>}
              </TableCell>
              <TableCell className="pr-4 whitespace-normal">
                {!run ? (
                  <span className="text-muted-foreground">Not read yet</span>
                ) : items.length === 0 ? (
                  <span className="text-muted-foreground">No items found</span>
                ) : (
                  <span className="flex flex-wrap gap-x-3 gap-y-1">
                    {TRAYS.map((t) => ({ t, n: items.filter((i) => i.tray === t).length })).filter((x) => x.n > 0).map(({ t, n }) => (
                      <span key={t} className="inline-flex items-center gap-1.5"><span className="tabular-nums">{n}</span><TrayBadge tray={t} /></span>
                    ))}
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
