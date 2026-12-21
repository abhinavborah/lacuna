import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import summary from "@/features/tests/summary.json";
import { headline, pct, pValue, range } from "@/features/tests/format";

type Miss = { claimId: string; name: string; text: string };
type Wrong = { claimId: string; name: string; quote: string; label: string | null };
type Side = { missed: Miss[]; falseRows: Wrong[] };
const { methods: m, paired: p, claims } = summary;
const nl: Side = m.noletter as unknown as Side;
const pl: Side = m.plain as unknown as Side;
const money = (n: number) => `$${n.toFixed(2)}`;
const cell = "tabular-nums";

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
                <Link className="font-medium text-link underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" href={`/claims/${r.claimId}`}>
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

export default function Page() {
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
  return (
    <>
      <PageHeader title="Test results">
        {headline(m.noletter, m.plain, p.p)} The test used {claims.length} held-out claims.
      </PageHeader>
      <div className="grid w-full min-w-0 items-start gap-8 xl:grid-cols-2 px-4 pb-12 md:px-8">
        <section className="flex min-w-0 flex-col gap-3" aria-labelledby="measures">
          <h2 id="measures" className="text-lg font-semibold">Measures</h2>
          <div className="overflow-hidden rounded-xl border bg-card"><Table>
            <TableHeader>
              <TableRow>
                <TableHead>Measure</TableHead>
                <TableHead className="text-right">Lacuna</TableHead>
                <TableHead className="text-right">Plain prompt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {measures.map(([k, a, b]) => (
                <TableRow key={k}>
                  <TableCell>{k}</TableCell>
                  <TableCell className={`${cell} text-right`}>{a}</TableCell>
                  <TableCell className={`${cell} text-right`}>{b}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></div>
          <p className="text-sm text-muted-foreground">
            Paired by item: {p.both} found by both, {p.onlyNoletter} only by Lacuna, {p.onlyPlain} only by the plain prompt, {p.neither} by neither. Exact McNemar p value: {pValue(p.p)}. With so few differing items, this test cannot tell the two apart.
          </p>
        </section>

        <section className="flex min-w-0 flex-col gap-3" aria-labelledby="claims">
          <h2 id="claims" className="text-lg font-semibold">Held-out claims</h2>
          <div className="overflow-hidden rounded-xl border bg-card"><Table>
            <TableHeader>
              <TableRow>
                <TableHead>Claim</TableHead>
                <TableHead className="text-right">Entries</TableHead>
                <TableHead className="text-right">To find</TableHead>
                <TableHead className="text-right">Lacuna</TableHead>
                <TableHead className="text-right">Plain prompt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {claims.map((c) => (
                <TableRow key={c.claimId}>
                  <TableCell>
                    <Link className="font-medium text-link underline-offset-2 hover:underline focus-visible:rounded focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" href={`/claims/${c.claimId}`}>
                      {c.claimId}
                    </Link>
                  </TableCell>
                  <TableCell className={`${cell} text-right`}>{c.entries}</TableCell>
                  <TableCell className={`${cell} text-right`}>{c.labels}</TableCell>
                  <TableCell className={`${cell} text-right`}>{c.noletter.found} found, {c.noletter.rows - c.noletter.correctRows} false</TableCell>
                  <TableCell className={`${cell} text-right`}>{c.plain.found} found, {c.plain.rows - c.plain.correctRows} false</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></div>
        </section>

        <section className="flex min-w-0 flex-col gap-4 xl:col-span-2" aria-labelledby="misses">
          <h2 id="misses" className="text-lg font-semibold">Missed items and false rows</h2>
          <Rows title="Lacuna, missed" rows={nl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="Lacuna missed none." />
          <Rows title="Lacuna, false rows" rows={nl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}, which has a different answer in the key` : "matches no item in the key" }))} empty="Lacuna listed no false rows." />
          <Rows title="Plain prompt, missed" rows={pl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="The plain prompt missed none." />
          <Rows title="Plain prompt, false rows" rows={pl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}` : "matches no item in the key" }))} empty="The plain prompt listed no false rows." />
        </section>

        <section className="flex min-w-0 flex-col gap-2" aria-labelledby="how">
          <h2 id="how" className="text-lg font-semibold">How the test was done and its limits</h2>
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
          <p className="max-w-prose text-sm text-muted-foreground">
            Paintings, all public domain: J. M. W. Turner, <a href="https://clevelandart.org/art/1942.647" className="text-link underline underline-offset-2">The Burning of the Houses of Lords and Commons</a>, 1835. Hans Holbein the Younger, The Merchant Georg Gisze, 1532. Johannes Vermeer, Woman Reading a Letter, about 1663. Gerard ter Borch, <a href="https://www.metmuseum.org/art/collection/search/435714" className="text-link underline underline-offset-2">Curiosity</a>, about 1660.
          </p>
        </section>
      </div>
    </>
  );
}
