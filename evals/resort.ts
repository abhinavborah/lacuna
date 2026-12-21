import type { ClaimFile, RunResult } from "@/contract";
import { sortItems, type Group } from "@/engine/sort";

/** Runs the tray rules again on a saved run. No model call: the events and links are the ones the model gave. */
export function resort(run: RunResult, claim: ClaimFile): RunResult {
  if (run.errors.length) return run;
  const groups: Group[] = run.items.map((i) => ({
    name: i.name,
    unjoined: i.whatHappened.startsWith("Not joined"),
    events: i.events.map((e) => ({ ...e, item: i.name, reason: i.reason?.entryId === e.entryId ? i.reason.text : null })),
    links: i.letterLinks.map(({ namesReason, ...l }) => ({ ...l, reason: namesReason ? (i.reason?.entryId === l.entryId ? i.reason.text : l.quote) : null })),
  }));
  return { ...run, items: sortItems(claim, groups) };
}
