import Link from "next/link";
import { pValue } from "@/features/tests/format";
import { Compare, type CompareRow } from "./compare";
import { sum, type LetterTest } from "./letter-tests";

const KIND: Record<string, string> = {
  implied: "Implied (a no in other words)",
  later_promise: "Letter promises, the no comes later",
  partial_letter: "Letter covers only some items",
  short_pay: "Paid in part, no reason",
  turned: "Approved first, refused later",
  two_names: "One item under two names",
};
const money = (n: number) => `$${n.toFixed(2)}`;
const kindLabel = (k: string) => KIND[k] ?? k.replace(/_/g, " ");

/** The one sentence a reader needs first. It says plainly who gave more ready letters. */
export function letterHeadline({ data: d }: LetterTest) {
  const l = sum(d.lacuna.ready);
  const p = sum(d.plain.ready);
  const n = d.lacuna.itemRuns;
  const claims = Object.keys(d.paired.readyByClaim.lacuna).length;
  const a = `Of ${n} item runs, one plain prompt gave ${p} letters ready to approve. Lacuna gave ${l}.`;
  if (l === p) return `${a} The two are level.`;
  const better = p > l ? "plain prompt" : "Lacuna";
  return d.paired.p < 0.05
    ? `${a} The ${better} did better, and the gap is larger than chance usually gives (sign flip test over ${claims} claims, p = ${pValue(d.paired.p)}).`
    : `${a} The gap could be chance (sign flip test over ${claims} claims, p = ${pValue(d.paired.p)}).`;
}

export function LetterTestSection({ test, headingId }: { test: LetterTest; headingId: string }) {
  const { lacuna: a, plain: b, paired } = test.data;
  const n = a.itemRuns;
  const runs = n / a.items;
  const both = (f: (s: typeof a) => string): [string, string] => [f(a), f(b)];
  const rows: [string, [string, string]][] = [
    ["Letters ready to approve", both((s) => `${sum(s.ready)} of ${n}`)],
    ["Ready, in each of the three runs", both((s) => s.ready.join(", "))],
    ["Items ready in all runs", both((s) => `${s.readyInEveryRun} of ${s.items}`)],
    ["Items with the same result in all runs", both((s) => `${s.sameResult} of ${s.items}`)],
    ["Refusals found", both((s) => `${s.checks.found} of ${n}`)],
    ["False rows", both((s) => String(s.falseRows))],
    ["Letters with a reason the file does not hold", both((s) => String(s.invented))],
    ["Cost of all runs", both((s) => money(s.costUsd))],
    ["Time of all runs", both((s) => `${s.minutes} min`)],
  ];
  const measures: CompareRow[] = rows.map(([k, [x, y]]) => ({ key: k, label: k, a: x, b: y }));
  const kinds = Object.keys(a.kinds ?? {});
  const byKind: CompareRow[] = kinds.map((k) => {
    const f = (s: typeof a) => `${s.kinds![k].ready} ready, ${s.kinds![k].found} found, of ${s.kinds![k].of}`;
    return { key: k, label: kindLabel(k), a: f(a), b: f(b) };
  });
  const ids = Object.keys(paired.readyByClaim.lacuna);
  const perClaim: CompareRow[] = ids.map((id) => ({
    key: id,
    label: (
      <Link className="font-medium text-link underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" href={`/claims/${id}`}>
        {id}
      </Link>
    ),
    a: `${paired.readyByClaim.lacuna[id]} of ${n / ids.length}`,
    b: `${paired.readyByClaim.plain[id]} of ${n / ids.length}`,
  }));
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 id={headingId} className="font-serif text-2xl font-medium">{test.title}</h2>
        <p className="max-w-prose text-base">{letterHeadline(test)}</p>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">Measures</h3>
        <Compare rows={measures} first="Measure" />
        <p className="max-w-prose text-sm text-muted-foreground">
          Each method read {ids.length} claims, {a.items} items that need a letter, {runs} times. A letter is ready when it passes all nine checks. The judge is a model, not a person.
        </p>
      </div>
      {byKind.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">By kind of refusal</h3>
          <Compare rows={byKind} first="Kind" />
        </div>
      )}
      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">By claim</h3>
        <Compare rows={perClaim} first="Claim, ready letters" />
      </div>
    </section>
  );
}
