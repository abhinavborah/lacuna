import type { ReactNode } from "react";

export type CompareRow = { key: string; label: ReactNode; a: ReactNode; b: ReactNode };

const COLS = "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]";

/**
 * Two methods side by side. From md up it reads as a table. On a phone each row stacks:
 * the label on top, then the two values under their own names, so no column is cut off.
 */
export function Compare({ rows, first, aName = "Lacuna", bName = "Plain prompt" }: { rows: CompareRow[]; first: string; aName?: string; bName?: string }) {
  return (
    <div className="rounded-xl border bg-card">
      <div aria-hidden className={`hidden gap-x-6 border-b px-4 py-2.5 text-sm font-medium text-muted-foreground md:grid ${COLS}`}>
        <span>{first}</span>
        <span className="text-right">{aName}</span>
        <span className="text-right">{bName}</span>
      </div>
      <dl className="divide-y divide-border">
        {rows.map((r) => (
          <div key={r.key} className={`grid grid-cols-2 gap-x-4 gap-y-1.5 px-4 py-3 md:items-baseline md:gap-x-6 ${COLS}`}>
            <dt className="col-span-2 text-base md:col-span-1">{r.label}</dt>
            <dd className="m-0 text-base tabular-nums md:text-right">
              <span className="block text-xs text-muted-foreground md:sr-only">{aName}</span>
              {r.a}
            </dd>
            <dd className="m-0 text-base tabular-nums md:text-right">
              <span className="block text-xs text-muted-foreground md:sr-only">{bName}</span>
              {r.b}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
