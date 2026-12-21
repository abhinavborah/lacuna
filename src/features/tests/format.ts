export type Range = { low: number; high: number };
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const range = (r: Range) => `${pct(r.low)} to ${pct(r.high)}`;
export const pValue = (p: number) => (p < 0.001 ? "below 0.001" : p.toFixed(3));

type Side = { found: number; n: number; range: Range };
/** The first sentence of the page. It says plainly when the plain prompt is as good or better. */
export function headline(nl: Side, plain: Side, p: number): string {
  const a = `NoLetter found ${nl.found} of ${nl.n} unwritten refusals (${range(nl.range)}). The plain prompt found ${plain.found} of ${plain.n} (${range(plain.range)}).`;
  const verdict =
    plain.found > nl.found
      ? "The plain prompt found more than NoLetter."
      : plain.found === nl.found
        ? "The plain prompt found as many as NoLetter."
        : p < 0.05
          ? "The gap is larger than chance alone would usually give."
          : "This test shows no real difference between them: chance could explain the gap.";
  return `${a} ${verdict}`;
}
