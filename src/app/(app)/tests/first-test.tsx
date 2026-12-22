import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import summary from "@/features/tests/summary.json";
import { better, chanceAnswer, chanceWords, headline, pValue, range } from "@/features/tests/format";
import { Compare, FIRST_METHODS, Headline, LINK, money, Stat, StatOne, type Row } from "./parts";

type Miss = { claimId: string; name: string; text: string };
type Wrong = { claimId: string; name: string; quote: string; label: string | null };
type Side = { missed: Miss[]; falseRows: Wrong[] };
const { methods: m, paired: p, claims } = summary;
const nl: Side = m.noletter as unknown as Side;
const pl: Side = m.plain as unknown as Side;
const tok = (n: number) => n.toLocaleString("en-US");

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

/** The 8 claim test, kept as the last tab. */
export function FirstTest() {
  const n = (label: string, x: number, y: number, fmt: (v: number) => string, higher = true): Row => {
    const [wa, wb] = better(x, y, higher);
    return { key: label, label, a: fmt(x), b: fmt(y), winA: wa, winB: wb };
  };
  const measures: Row[] = [
    { ...n("Unwritten refusals found", m.noletter.found, m.plain.found, (v) => `${v} of ${m.noletter.n}`), a: `${m.noletter.found} of ${m.noletter.n} (${range(m.noletter.range)})`, b: `${m.plain.found} of ${m.plain.n} (${range(m.plain.range)})` },
    { key: "rows", label: "Rows listed", a: String(m.noletter.rows), b: String(m.plain.rows) },
    { key: "share", label: "Correct rows, share of all rows", a: `${Math.round((m.noletter.correctShare ?? 0) * 100)}%`, b: `${Math.round((m.plain.correctShare ?? 0) * 100)}%`, ...(() => { const [x, y] = better(m.noletter.correctShare ?? 0, m.plain.correctShare ?? 0); return { winA: x, winB: y }; })() },
    n("False rows", m.noletter.falseRowCount, m.plain.falseRowCount, String, false),
    n("Cannot tell items listed as refusals", m.noletter.cannotTellListed, m.plain.cannotTellListed, String, false),
    n("Quotes not in the file", m.noletter.badQuotes, m.plain.badQuotes, (v) => `${v} of ${m.noletter.quotes}`, false),
    { key: "tokens", label: "Tokens in and out", a: `${tok(m.noletter.inputTokens)} / ${tok(m.noletter.outputTokens)}`, b: `${tok(m.plain.inputTokens)} / ${tok(m.plain.outputTokens)}` },
    n("Cost", m.noletter.costUsd, m.plain.costUsd, money, false),
    n("Time", m.noletter.seconds, m.plain.seconds, (v) => `${v} s`, false),
  ];
  const claimRows: Row[] = claims.map((c) => {
    const fa = c.noletter.rows - c.noletter.correctRows;
    const fb = c.plain.rows - c.plain.correctRows;
    const [wa, wb] = better(c.noletter.found, c.plain.found);
    return {
      key: c.claimId,
      label: (
        <span>
          <Link className={LINK} href={`/claims/${c.claimId}`}>
            {c.claimId}
          </Link>
          <span className="block text-xs text-muted-foreground">
            {c.entries} entries, {c.labels} to find
          </span>
        </span>
      ),
      a: `${c.noletter.found} found, ${fa} false`,
      b: `${c.plain.found} found, ${fb} false`,
      winA: wa,
      winB: wb,
    };
  });
  // Bold marks a winner only where the test says the gap is unlikely to be chance.
  const [fa, fb] = p.p < 0.05 ? better(m.noletter.found, m.plain.found) : [false, false];
  const missed = nl.missed.length + pl.missed.length;
  const wrong = nl.falseRows.length + pl.falseRows.length;
  return (
    <section aria-label="First test" className="flex max-w-6xl min-w-0 flex-col gap-6">
      <Headline title={`First test on ${claims.length} held-out claims`} verdict={headline(m.noletter, m.plain, p.p)}>
        <Stat names={FIRST_METHODS} label={`Refusals found, of ${m.noletter.n}`} a={{ text: String(m.noletter.found), win: fa }} b={{ text: String(m.plain.found), win: fb }} />
        <StatOne label="Could it be chance?" value={chanceAnswer(p.p)} note={`${chanceWords(p.p)} With so few differing items, this test cannot tell the two apart. McNemar test, p = ${pValue(p.p)}.`} />
        <Stat names={FIRST_METHODS} label="False rows" a={{ text: String(m.noletter.falseRowCount) }} b={{ text: String(m.plain.falseRowCount) }} />
        <Stat names={FIRST_METHODS} label="Cost" a={{ text: money(m.noletter.costUsd) }} b={{ text: money(m.plain.costUsd) }} note={`Time: Lacuna ${m.noletter.seconds} s, plain prompt ${m.plain.seconds} s.`} />
      </Headline>
      <Accordion multiple>
        <AccordionItem value="claims">
          <AccordionTrigger summary={`${claims.length} claims. Paired by item: ${p.both} found by both, ${p.onlyNoletter} only by Lacuna, ${p.onlyPlain} only by the one-call prompt, ${p.neither} by neither.`}>By claim</AccordionTrigger>
          <AccordionContent>
            <Compare names={FIRST_METHODS} rows={claimRows} first="Claim" wrap />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="measures">
          <AccordionTrigger summary={`All ${measures.length} measures, side by side.`}>All measures</AccordionTrigger>
          <AccordionContent>
            <Compare names={FIRST_METHODS} rows={measures} first="Measure" wrap />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="missed">
          <AccordionTrigger summary={`${missed} missed items and ${wrong} false rows, with the quotes.`}>Missed items and false rows</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-4 p-4 pt-1">
              <Rows title="Lacuna, missed" rows={nl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="Lacuna missed none." />
              <Rows title="Lacuna, false rows" rows={nl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}, which has a different answer in the key` : "matches no item in the key" }))} empty="Lacuna listed no false rows." />
              <Rows title="One-call prompt, missed" rows={pl.missed.map((x) => ({ claimId: x.claimId, name: x.name, text: x.text }))} empty="The plain prompt missed none." />
              <Rows title="One-call prompt, false rows" rows={pl.falseRows.map((x) => ({ claimId: x.claimId, name: x.name, text: x.quote, note: x.label ? `matches ${x.label}` : "matches no item in the key" }))} empty="The plain prompt listed no false rows." />
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="how" data-tour="tests-how">
          <AccordionTrigger summary="Same model and files for both. One pass, so the ranges are wide.">How the test was done and its limits</AccordionTrigger>
          <AccordionContent>
            <ul className="m-0 flex list-disc flex-col gap-1.5 px-4 pt-1 pb-4 pl-9 text-sm">
            <li>Both methods used the same model, {summary.model}, through the claude command, on the same masked files.</li>
            <li>The one-call prompt reads the whole file in one call. It was told what an unwritten refusal is and was not given the answer key.</li>
            <li>A refusal counts as found when its item shares an entry id with the key, or has the same name or an alias. Each row can match only one key item.</li>
            <li>The claim files are synthetic. Claude wrote them, separately from the prompts under test. No insurer data was used.</li>
            <li>After the runs, a review found one wrong label, the East fence in C-0526. It is corrected here, and both methods missed it. Four other labels are open to debate.</li>
            <li>The review also found errors in the rules that set the trays. They are fixed in this app. The score is still the one from before the fix, because these claims are no longer new to the rules.</li>
            <li>One pass, {summary.n} items in {claims.length} claims. The ranges are wide for a sample this small.</li>
            <li>Both methods scored near the top, so these files may be too easy to separate them. Longer or messier files could give another result.</li>
            <li>Costs use the engine price per token. The one-call prompt is one call per claim, so it is cheaper and faster.</li>
            <li>Nothing here says how the tool does on a real insurer file.</li>
          </ul>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
