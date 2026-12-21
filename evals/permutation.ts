/** Two sided exact sign flip test on paired differences, one for each claim. */
export function signFlip(diffs: number[]): number {
  const real = Math.abs(diffs.reduce((a, b) => a + b, 0));
  let as = 0;
  for (let m = 0; m < 2 ** diffs.length; m++) if (Math.abs(diffs.reduce((s, d, i) => s + (m & (1 << i) ? -d : d), 0)) >= real) as++;
  return as / 2 ** diffs.length;
}
