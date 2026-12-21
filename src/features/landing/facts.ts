import { applyDecisions, type RunResult } from "@/contract";
import { exampleDecisions } from "@/db/examples";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Every figure on the landing page that comes from the saved runs. Nothing here is typed by hand. */
export function landingFacts(runs: RunResult[], claimCount: number, testClaims: number) {
  // The first state of the app: saved runs plus the example decisions, the same state the worklist and the sidebar start from.
  const trays = runs.flatMap((r) =>
    applyDecisions(r.items, exampleDecisions.filter((d) => d.claimId === r.claimId)).filter((i) => i.tray === "needs_letter"),
  );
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
