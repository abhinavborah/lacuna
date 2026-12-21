import type { RunResult } from "@/contract";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Every figure on the landing page that comes from the saved runs. Nothing here is typed by hand. */
export function landingFacts(runs: RunResult[], claimCount: number, testClaims: number) {
  const trays = runs.flatMap((r) => r.items.filter((i) => i.tray === "needs_letter"));
  const last = runs.reduce((t, r) => Math.max(t, Date.parse(r.finishedAt)), 0);
  return {
    refusals: trays.length,
    longest: trays.reduce((m, i) => Math.max(m, i.days ?? 0), 0),
    read: runs.length,
    claims: claimCount,
    model: runs[0]?.model ?? "",
    lastRun: last ? when.format(new Date(last)) : "",
    testClaims,
  };
}
