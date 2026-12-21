import Image from "next/image";
import Link from "next/link";
import rack from "@/assets/letter-rack.webp";
import { InkShader } from "@/components/ink-shader";
import { FLAG_LABEL, TRAYS, TRAY_LABEL, formatDate, formatMoney, type Item, type Tray } from "@/contract";
import type { ClaimRecord } from "@/db/queries";
import { Search } from "lucide-react";
import { Envelope } from "@/components/envelope";
import { SelectBox } from "@/components/select-box";
import { Tag, TrayBadge } from "@/components/tray-badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ExportButton } from "./export-button";
import { PAGE_SIZE, filterRows, rowsOf, sortRows, summarize, toCsv, trayCounts } from "./logic";

export type Params = { view?: string; tab?: string; q?: string; status?: string; state?: string; page?: string };

const field = "h-8 rounded-lg border border-input bg-card shadow-xs px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function href(p: Params, change: Params) {
  const next = Object.entries({ ...p, ...change }).filter(([, v]) => v);
  return next.length ? `/?${new URLSearchParams(next as [string, string][])}` : "/";
}

export function Summary({ claims }: { claims: ClaimRecord[] }) {
  const s = summarize(claims);
  return (
    <>
      <header className="ink-field relative isolate m-2 overflow-hidden rounded-2xl text-white md:m-3">
        <InkShader className="absolute inset-0 -z-20" />
        <Image
          src={rack}
          alt=""
          priority
          sizes="(min-width: 768px) 70vw, 100vw"
          className="absolute top-0 right-0 -z-10 h-44 w-full object-cover object-[35%_40%] mask-b-from-40% md:h-full md:w-[68%] md:object-[50%_42%] md:mask-b-from-100% md:mask-l-from-55% md:mask-r-from-80%"
        />
        <div className="flex flex-col justify-end px-5 pt-40 pb-6 md:min-h-76 md:max-w-[27rem] md:px-8 md:py-9">
          <h1 className="font-serif text-4xl leading-[1.08] font-medium text-balance md:text-5xl">
            {s.total === 0 ? "There are no claims yet" : s.read === 0 ? "No claim is read yet" : `${s.refusals} ${s.refusals === 1 ? "refusal" : "refusals"} never got a letter`}
          </h1>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-pretty text-white/85">
            {s.total === 0
              ? "Add a claim to start."
              : s.read === 0
                ? "Open a claim and run it."
                : `They sit in ${s.claimsWithRefusal} of ${s.read} claims read, and ${s.paidWithRefusal} of those ${s.paidWithRefusal === 1 ? "is" : "are"} marked paid. All claims here are synthetic.`}
          </p>
        </div>
      </header>
      {s.total > 0 && (
        <div className="px-4 md:px-8">
          <Rack claims={claims} />
        </div>
      )}
    </>
  );
}

const RACK = 12;

/** One slot per claim, like a mail rack. Most empty envelopes first, claims nobody read last. */
function Rack({ claims }: { claims: ClaimRecord[] }) {
  const slots = claims
    .map((c) => ({ c, gaps: c.items.filter((i) => i.tray === "needs_letter").length, sent: c.items.filter((i) => i.tray === "letter_sent").length }))
    .sort((a, b) => Number(!a.c.run) - Number(!b.c.run) || b.gaps - a.gaps || a.c.file.id.localeCompare(b.c.file.id))
    .slice(0, RACK);
  return (
    <section aria-label="Claims by letters" className="mt-5">
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 xl:grid-cols-6">
        {slots.map(({ c, gaps, sent }) => (
          <li key={c.file.id} className="bg-card">
            <Link href={`/claims/${c.file.id}`} className="flex h-full min-h-24 flex-col justify-between gap-3 px-3.5 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset">
              <span className="flex min-w-0 flex-col">
                <span className="line-clamp-2 text-sm leading-snug font-medium text-pretty">{c.file.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {c.file.id}, {c.file.status}
                </span>
              </span>
              {c.run ? (
                <span className="flex flex-wrap gap-1" role="img" aria-label={`${gaps} with no letter, ${sent} with a letter`}>
                  {Array.from({ length: gaps }, (_, i) => <Envelope key={`g${i}`} kind="empty" />)}
                  {Array.from({ length: sent }, (_, i) => <Envelope key={`s${i}`} kind="full" />)}
                  {gaps + sent === 0 && <span className="text-xs text-muted-foreground">No refusal found</span>}
                </span>
              ) : (
                <span className="text-xs font-medium text-link">Not read yet</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><Envelope kind="empty" /> Refused, no letter</span>
        <span className="flex items-center gap-1.5"><Envelope kind="full" /> Refused, has a letter</span>
        {claims.length > RACK && <Link href="/?view=claims" className="text-link underline underline-offset-2">All {claims.length} claims</Link>}
      </p>
    </section>
  );
}

/** The words in the file that say no. */
const noOf = (i: Item) => (i.events.find((e) => e.kind === "refusal" || e.kind === "stop") ?? i.events.find((e) => e.kind === "part_payment") ?? i.events.at(-1))?.quote;

/** Request, answer, letter. Shows where the trail breaks. */
function Trail({ item }: { item: Item }) {
  const asked = item.events.some((e) => e.kind === "request");
  const answered = item.events.some((e) => e.kind !== "request");
  const kind = item.tray === "needs_letter" ? "empty" : item.tray === "letter_sent" ? "full" : "blank";
  return (
    <span className="flex items-center" role="img" aria-label={`${asked ? "Asked" : "No request found"}, ${answered ? "answered" : "no answer found"}, ${kind === "empty" ? "no letter" : kind === "full" ? "has a letter" : "no letter needed or not known"}`}>
      <span className={cn("size-2.5 rounded-full border-[1.5px]", asked ? "border-primary bg-primary" : "border-input")} />
      <span className={cn("h-px w-4", asked && answered ? "bg-primary" : "bg-input")} />
      <span className={cn("size-2.5 rounded-full border-[1.5px]", answered ? "border-primary bg-primary" : "border-input")} />
      <span className={cn("w-4 border-t", kind === "empty" ? "border-dashed border-stamp" : kind === "full" ? "border-primary" : "border-input")} />
      <Envelope kind={kind} />
    </span>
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
          <Link key={t} href={href({ ...base, tab: undefined, page: undefined }, { tab: t === "needs_letter" ? undefined : t })} aria-current={t === tray ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2 border-b-2 pb-2.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", t === tray ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {TRAY_LABEL[t]} <span className={cn("rounded-md px-1.5 text-xs leading-5 tabular-nums", t === "needs_letter" ? "bg-amber bg-(image:--fill-missing) text-amber-ink" : "bg-sand text-muted-foreground")}>{counts[t]}</span>
          </Link>
        ))}
      </nav>

      <form method="get" action="/" role="search" className="flex flex-wrap items-center gap-2 px-4 md:px-8">
        {base.tab && <input type="hidden" name="tab" value={base.tab} />}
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
        {(q || status || state) && <Link href={href({}, { tab: base.tab })} className={buttonVariants({ variant: "ghost" })}>Clear</Link>}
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
                  <TableHead className="pl-4">Item</TableHead>
                  <TableHead>Asked, answered, letter</TableHead>
                  <TableHead>What happened</TableHead>
                  <TableHead>Claim</TableHead>
                  <TableHead className="text-right">Open amount</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead className="pr-4">Flags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ item, claim }) => (
                  <TableRow key={`${claim.id}/${item.id}`}>
                    <TableCell className="max-w-64 min-w-50 pl-4 whitespace-normal">
                      <Link href={`/claims/${claim.id}?item=${encodeURIComponent(item.id)}`} className="rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                        {item.name}
                      </Link>
                      {noOf(item) && <p className="mt-0.5 line-clamp-1 font-serif text-[15px] leading-snug text-muted-foreground italic">&ldquo;{noOf(item)}&rdquo;</p>}
                    </TableCell>
                    <TableCell>
                      <Trail item={item} />
                    </TableCell>
                    <TableCell className="min-w-44 whitespace-normal">{item.whatHappened}</TableCell>
                    <TableCell>
                      <span className="block max-w-36 min-[1400px]:max-w-48 truncate" title={claim.title}>{claim.title}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">{claim.id}, {claim.status}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(item.amountOpen)}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.days ?? "Not stated"}</TableCell>
                    <TableCell className="pr-4">
                      <span className="flex flex-col items-start gap-1 min-[1400px]:flex-row">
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
    <section aria-label="Claims" className="mx-4 overflow-hidden rounded-xl border bg-card md:mx-8">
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
