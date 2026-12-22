export type Range = { low: number; high: number };
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const range = (r: Range) => `${pct(r.low)} to ${pct(r.high)}`;
export const pValue = (p: number) => (p < 0.001 ? "below 0.001" : p.toFixed(3));

type Side = { found: number; n: number; range: Range };
/** The first sentence of the page. It says plainly when the one-call prompt is as good or better. */
export function headline(nl: Side, plain: Side, p: number): string {
  const a = `Lacuna found ${nl.found} of ${nl.n} unwritten refusals (${range(nl.range)}). The one-call prompt found ${plain.found} of ${plain.n} (${range(plain.range)}).`;
  const verdict =
    plain.found > nl.found
      ? "The one-call prompt found more than Lacuna."
      : plain.found === nl.found
        ? "The one-call prompt found as many as Lacuna."
        : p < 0.05
          ? "The gap is larger than chance alone would usually give."
          : "This test shows no real difference between them: chance could explain the gap.";
  return `${a} ${verdict}`;
}

/** The p value in plain words. */
export const chanceWords = (p: number) =>
  p < 0.01 ? "Chance alone gives a gap this large in fewer than 1 of 100 samples." : `Chance alone gives a gap this large in about ${Math.round(p * 100)} of 100 samples.`;

/** The short answer to "Could it be chance?", with the same 0.05 line the headline uses. */
export const chanceAnswer = (p: number) =>
  p < 0.01 ? "Unlikely, under 1 in 100" : `${p < 0.05 ? "Unlikely" : "Yes"}, ${Math.round(p * 100)} in 100`;

/** Which side is better. A tie marks neither. Weight shows it, never colour. */
export const better = (a: number, b: number, higherIsBetter = true): [boolean, boolean] => (a === b ? [false, false] : higherIsBetter === a > b ? [true, false] : [false, true]);
