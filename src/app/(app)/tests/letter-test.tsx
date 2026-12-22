import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { better, chanceAnswer, chanceWords, pValue } from "@/features/tests/format";
import { sum, type LetterTest } from "./letter-tests";
import { Compare, Headline, LINK, METHODS, money, Stat, StatOne, type Row } from "./parts";

const KIND: Record<string, string> = {
  implied: "Implied (a no in other words)",
  later_promise: "Letter promises, the no comes later",
  partial_letter: "Letter covers only some items",
  short_pay: "Paid in part, no reason",
  turned: "Approved first, refused later",
  two_names: "One item under two names",
  amount_revised: "Amount changed before the no",
  bundle_line: "One line covers many items",
  claw_back: "Paid, then taken back",
  conditional: "Yes only if, and the if failed",
  late_entry: "Refusal entered long after",
  multi_turn: "Yes and no more than once",
  reason_replaced: "A new reason replaces the old",
  three_names: "One item under three names",
};
const kindLabel = (k: string) => KIND[k] ?? k.replace(/_/g, " ");

/** The one sentence a reader needs first. It says plainly who gave more ready letters. */
export function letterHeadline({ data: d }: LetterTest) {
  const l = sum(d.lacuna.ready);
  const p = sum(d.plain.ready);
  const counts = `Lacuna ${l}, naive prompt ${p}, of ${d.lacuna.itemRuns} item runs.`;
  if (l === p) return `The two gave the same number of ready letters: ${counts}`;
  // Name a winner only when the sign flip test says the gap is unlikely to be chance.
  if (d.paired.p >= 0.05) return `No clear winner: ${counts} A gap this size could be chance.`;
  return `${p > l ? "The naive prompt" : "Lacuna"} gave more ready letters: ${counts} The gap is unlikely to be chance.`;
}

/** A bar per method for each kind, with its number at the end. Same scale for all bars. */
function KindBars({ kinds }: { kinds: [string, { lacuna: { found: number; ready: number }; plain: { found: number; ready: number }; of: number }][] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-4 p-4">
      {kinds.map(([k, v]) => (
        <li key={k} className="flex flex-col gap-1.5">
          <span className="text-sm">{kindLabel(k)}</span>
          {([[METHODS[0], v.lacuna, "bg-foreground"], [METHODS[1], v.plain, "bg-muted-foreground/45"]] as const).map(([name, s, fill]) => (
            <div key={name} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 text-xs">
              <span className="text-muted-foreground">{name}</span>
              <span className="h-2 rounded-full bg-muted" role="img" aria-label={`${name}: ${s.ready} of ${v.of} letters ready`}>
                <span className={`block h-full rounded-full ${fill}`} style={{ width: `${(s.ready / v.of) * 100}%` }} />
              </span>
              <span className="w-24 text-right text-sm tabular-nums">
                {s.ready} of {v.of}
              </span>
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}

export function LetterTestSection({ test }: { test: LetterTest }) {
  const { lacuna: a, plain: b, paired } = test.data;
  const n = a.itemRuns;
  const runs = n / a.items;
  const ids = Object.keys(paired.readyByClaim.lacuna);
  const la = sum(a.ready);
  const lb = sum(b.ready);

  const num = (label: string, x: number, y: number, fmt: (v: number) => string, higher = true): Row => {
    const [wa, wb] = better(x, y, higher);
    return { key: label, label, a: fmt(x), b: fmt(y), winA: wa, winB: wb };
  };
  const of = (v: number) => `${v} of ${n}`;
  const measures: Row[] = [
    num("Letters ready to approve", la, lb, of),
    { key: "runs", label: "Ready, in each of the three runs", a: a.ready.join(", "), b: b.ready.join(", ") },
    num("Items ready in all runs", a.readyInEveryRun, b.readyInEveryRun, (v) => `${v} of ${a.items}`),
    num("Items with the same result in all runs", a.sameResult, b.sameResult, (v) => `${v} of ${a.items}`),
    num("Refusals found", a.checks.found, b.checks.found, of),
    num("False rows", a.falseRows, b.falseRows, String, false),
    num("Letters with a reason the file does not hold", a.invented, b.invented, String, false),
    num("Cost of all runs", a.costUsd, b.costUsd, money, false),
    num("Time of all runs", a.minutes, b.minutes, (v) => `${v} min`, false),
  ];

  const kinds = Object.entries(a.kinds ?? {}).map(([k, s]) => [k, { lacuna: s, plain: b.kinds![k], of: s.of }] as const);
  const gap = [...kinds].sort((x, y) => Math.abs(y[1].lacuna.ready - y[1].plain.ready) - Math.abs(x[1].lacuna.ready - x[1].plain.ready))[0];
  const kindSummary = gap && `Biggest gap: ${kindLabel(gap[0]).toLowerCase()}. Lacuna ${gap[1].lacuna.ready}, naive prompt ${gap[1].plain.ready}, of ${gap[1].of}.`;

  const perClaim: Row[] = ids.map((id) => {
    const x = paired.readyByClaim.lacuna[id];
    const y = paired.readyByClaim.plain[id];
    const [wa, wb] = better(x, y);
    return { key: id, label: <Link className={LINK} href={`/claims/${id}`}>{id}</Link>, a: String(x), b: String(y), winA: wa, winB: wb };
  });
  const behind = ids.filter((id) => paired.readyByClaim.plain[id] > paired.readyByClaim.lacuna[id]).length;
  const ahead = ids.filter((id) => paired.readyByClaim.plain[id] < paired.readyByClaim.lacuna[id]).length;

  // Bold marks a winner only where the test says the gap is unlikely to be chance.
  const [wl, wp] = paired.p < 0.05 ? better(la, lb) : [false, false];
  return (
    <section aria-label={test.title} className="flex max-w-6xl min-w-0 flex-col gap-6">
      <Headline title={test.title} verdict={letterHeadline(test)}>
        <Stat label={`Letters ready, of ${n}`} a={{ text: String(la), win: wl }} b={{ text: String(lb), win: wp }} />
        <StatOne label="Could it be chance?" value={chanceAnswer(paired.p)} note={`${chanceWords(paired.p)} Sign flip test, p = ${pValue(paired.p)}.`} />
        <Stat label={`Refusals found, of ${n}`} a={{ text: String(a.checks.found) }} b={{ text: String(b.checks.found) }} />
        <Stat label="Cost of all runs" a={{ text: money(a.costUsd) }} b={{ text: money(b.costUsd) }} note={`Time: Lacuna ${a.minutes} min, naive prompt ${b.minutes} min.`} />
      </Headline>
      <Accordion multiple>
        {kinds.length > 0 && (
          <AccordionItem value="kind">
            <AccordionTrigger summary={kindSummary}>By kind of refusal</AccordionTrigger>
            <AccordionContent>
              <KindBars kinds={kinds.map(([k, v]) => [k, v])} />
            </AccordionContent>
          </AccordionItem>
        )}
        <AccordionItem value="claim">
          <AccordionTrigger summary={`${ids.length} claims. The naive prompt is ahead on ${behind}, Lacuna on ${ahead}.`}>By claim</AccordionTrigger>
          <AccordionContent>
            <Compare rows={perClaim} first={`Claim, ready letters in ${runs} runs`} />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="measures">
          <AccordionTrigger summary={`All ${measures.length} measures, side by side.`}>All measures</AccordionTrigger>
          <AccordionContent>
            <Compare rows={measures} first="Measure" />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="how" data-tour="tests-how">
          <AccordionTrigger summary="What was read, what counts as ready, and the judge.">How the test was done and its limits</AccordionTrigger>
          <AccordionContent>
            <ul className="m-0 flex list-disc flex-col gap-1.5 px-4 pt-1 pb-4 pl-9 text-sm">
              <li>Each method read {ids.length} claims, {a.items} items that need a letter, {runs} times.</li>
              <li>A letter is ready when it passes all nine checks.</li>
              <li>The judge is a model, not a person.</li>
              <li>The claims are synthetic.</li>
            </ul>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
