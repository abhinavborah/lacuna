import Link from "next/link";
import summary from "@/features/tests/summary.json";
import { headline, pct, pValue, range } from "@/features/tests/format";
import { Compare, type CompareRow } from "./compare";

type Miss = { claimId: string; name: string; text: string };
type Wrong = { claimId: string; name: string; quote: string; label: string | null };
type Side = { missed: Miss[]; falseRows: Wrong[] };
const { methods: m, paired: p, claims } = summary;
const nl: Side = m.noletter as unknown as Side;
const pl: Side = m.plain as unknown as Side;
const money = (n: number) => `$${n.toFixed(2)}`;
const LINK = "font-medium text-link underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

function Rows({ title, rows, empty }: { title: string; rows: { claimId: string; name: string; text: string; note?: string }[]; empty: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-col gap-1 p-3 text-sm">
              <span>
                <Link className={LINK} href={`/claims/${r.claimId}`}>
                  {r.claimId}
                </Link>{" "}
                {r.name}
                {r.note && <span className="text-muted-foreground"> ({r.note})</span>}
              </span>
              <span className="font-serif text-base text-muted-foreground italic">&ldquo;{r.text}&rdquo;</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The 8 claim test, kept below the newer one. */
export function FirstTest() {
  const measures: [string, string, string][] = [
    ["Unwritten refusals found", `${m.noletter.found} of ${m.noletter.n} (${range(m.noletter.range)})`, `${m.plain.found} of ${m.plain.n} (${range(m.plain.range)})`],
    ["Rows listed", String(m.noletter.rows), String(m.plain.rows)],
    ["Correct rows, share of all rows", pct(m.noletter.correctShare ?? 0), pct(m.plain.correctShare ?? 0)],
    ["False rows", String(m.noletter.falseRowCount), String(m.plain.falseRowCount)],
    ["Cannot tell items listed as refusals", String(m.noletter.cannotTellListed), String(m.plain.cannotTellListed)],
    ["Quotes not in the file", `${m.noletter.badQuotes} of ${m.noletter.quotes}`, `${m.plain.badQuotes} of ${m.plain.quotes}`],
    ["Tokens in and out", `${m.noletter.inputTokens.toLocaleString("en-US")} / ${m.noletter.outputTokens.toLocaleString("en-US")}`, `${m.plain.inputTokens.toLocaleString("en-US")} / ${m.plain.outputTokens.toLocaleString("en-US")}`],
    ["Cost", money(m.noletter.costUsd), money(m.plain.costUsd)],
    ["Time", `${m.noletter.seconds} s`, `${m.plain.seconds} s`],
  ];
  const rows: CompareRow[] = measures.map(([k, a, b]) => ({ key: k, label: k, a, b }));
  const claimRows: CompareRow[] = claims.map((c) => ({
    key: c.claimId,
    label: (
      <span>
        <Link className={LINK} href={`/claims/${c.claimId}`}>
          {c.claimId}
        </Link>
        <span className="block text-sm text-muted-foreground">
          {c.entries} entries, {c.labels} to find
        </span>
      </span>
    ),
    a: `${c.noletter.found} found, ${c.noletter.rows - c.noletter.correctRows} false`,
    b: `${c.plain.found} found, ${c.plain.rows - c.plain.correctRows} false`,
  }));
  return (
    <section aria-labelledby="first-test" className="flex min-w-0 flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h2 id="first-test" className="font-serif text-2xl font-medium">First test, earlier</h2>
        <p className="max-w-prose text-base">
          {headline(m.noletter, m.plain, p.p)} The test used {claims.length} held-out claims.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">Measures</h3>
        <Compare rows={rows} first="Measure" />
        <p className="max-w-prose text-sm text-muted-foreground">
          Paired by item: {p.both} found by both, {p.onlyNoletter} only by Lacuna, {p.onlyPlain} only by the plain prompt, {p.neither} by neither. Exact McNemar p value: {pValue(p.p)}. With so few differing items, this test cannot tell the two apart.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold">Held-out claims</h3>
        <Compare rows={claimRows} first="Claim" />
      </div>
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-semibold">Missed items and false rows</h3>
          <Rows title="Lacuna, missed" rows={nl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="Lacuna missed none." />
          <Rows title="Lacuna, false rows" rows={nl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}, which has a different answer in the key` : "matches no item in the key" }))} empty="Lacuna listed no false rows." />
          <Rows title="Plain prompt, missed" rows={pl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="The plain prompt missed none." />
          <Rows title="Plain prompt, false rows" rows={pl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}` : "matches no item in the key" }))} empty="The plain prompt listed no false rows." />
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold">How the test was done and its limits</h3>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
            <li>Both methods used the same model, {summary.model}, through the claude command, on the same masked files.</li>
            <li>The plain prompt reads the whole file in one call. It was told what an unwritten refusal is and was not given the answer key.</li>
            <li>A refusal counts as found when its item shares an entry id with the key, or has the same name or an alias. One row takes one key item.</li>
            <li>The claim files are synthetic. Claude wrote them, separately from the prompts under test. No insurer data was used.</li>
            <li>After the runs, a review found one wrong label, the East fence in C-0526. It is corrected here, and both methods missed it. Four other labels are open to debate.</li>
            <li>The review also found errors in the rules that set the trays. They are fixed in this app. The score is still the one from before the fix, because these claims are no longer new to the rules.</li>
            <li>One pass, {summary.n} items in {claims.length} claims. The ranges are wide for a sample this small.</li>
            <li>Both methods scored near the top, so these files may be too easy to separate them. Longer or messier files could give another result.</li>
            <li>Costs use the engine price per token. The plain prompt is one call per claim, so it is cheaper and faster.</li>
            <li>Nothing here says how the tool does on a real insurer file.</li>
          </ul>
        </div>
    </section>
  );
}
