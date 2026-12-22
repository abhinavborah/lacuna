import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const LINK = "font-medium text-link underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";
export const money = (n: number) => `$${n.toFixed(2)}`;
export const METHODS = ["Lacuna", "Naive prompt"] as const;
/** The first run compared Lacuna with a one-call prompt that held Lacuna's rules, not a naive prompt. */
export const FIRST_METHODS = ["Lacuna", "One-call prompt"] as const;
type Names = readonly [string, string];

export type Value = { text: string; win?: boolean };
const w = (v: Value) => (v.win ? "font-semibold text-foreground" : "");

/** One key number: the label, then the two methods in the same order everywhere. */
export function Stat({ label, a, b, note, names = METHODS }: { label: string; a: Value; b: Value; note?: string; names?: Names }) {
  return (
    <Card size="sm" className="gap-2 px-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <dl className="m-0 flex flex-col gap-0.5 text-base tabular-nums">
        {([[names[0], a], [names[1], b]] as const).map(([name, v]) => (
          <div key={name} className="flex items-baseline justify-between gap-3">
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd className={`m-0 text-lg ${w(v)}`}>{v.text}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </Card>
  );
}

/** One key number for the pair, with its meaning in words. */
export function StatOne({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card size="sm" className="gap-2 px-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="m-0 text-lg tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </Card>
  );
}

export type Row = { key: string; label: ReactNode; a: string; b: string; winA?: boolean; winB?: boolean };

/** Two methods side by side. Numbers sit right, in tabular figures. The better value is heavier. */
export function Compare({ rows, first, wrap = false, names = METHODS }: { rows: Row[]; first: string; wrap?: boolean; names?: Names }) {
  return (
    <Table className={`[&_td]:whitespace-normal [&_td]:tabular-nums ${wrap ? "" : "[&_td:not(:first-child)]:whitespace-nowrap"}`}>
      <TableHeader className="bg-transparent">
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4">{first}</TableHead>
          <TableHead className="px-4 text-right">{names[0]}</TableHead>
          <TableHead className="px-4 text-right">{names[1]}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.key}>
            <TableCell className={`px-4 text-sm ${wrap ? "w-[44%]" : ""}`}>{r.label}</TableCell>
            <TableCell className={`px-4 text-right text-sm ${w({ text: r.a, win: r.winA })}`}>{r.a}</TableCell>
            <TableCell className={`px-4 text-right text-sm ${w({ text: r.b, win: r.winB })}`}>{r.b}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The headline block: title, one sentence, the key numbers. The tour points at it. */
export function Headline({ title, verdict, children }: { title: string; verdict: string; children: ReactNode }) {
  return (
    <div data-tour="tests-result" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-xl font-medium md:text-2xl">{title}</h2>
        <p className="max-w-prose text-base">{verdict}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
    </div>
  );
}
