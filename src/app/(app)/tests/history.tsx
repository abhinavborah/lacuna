import { sum, type LetterTest } from "./letter-tests";

/** One card per test, newest first like the tabs: which engine ran, the ready letters of each method, and what the test says. */
export function TestHistory({ tests }: { tests: LetterTest[] }) {
  if (tests.length < 2) return null;
  return (
    <ol aria-label="Tests so far" className={`m-0 grid max-w-6xl list-none gap-2 p-0 sm:gap-3 sm:grid-cols-2 ${tests.length > 2 ? "lg:grid-cols-3" : ""}`}>
      {tests.map((t) => {
        const l = sum(t.data.lacuna.ready);
        const p = sum(t.data.plain.ready);
        const sure = t.data.paired.p < 0.05;
        const verdict = !sure ? "No clear winner, could be chance" : `${l > p ? t.engine : "Naive prompt"} ahead, unlikely to be chance`;
        return (
          <li key={t.id} className="flex flex-col gap-1 rounded-xl border bg-card px-4 py-3 sm:gap-2 sm:p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{t.label.replace(" (newest)", "")}</span>
              <span className="text-sm text-muted-foreground">{t.engine}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 text-sm">
              <span>Lacuna <span className="font-medium tabular-nums sm:text-lg">{l}</span></span>
              <span>Naive prompt <span className="font-medium tabular-nums sm:text-lg">{p}</span></span>
              <span className="text-muted-foreground">of {t.data.lacuna.itemRuns}</span>
            </div>
            <p className={`m-0 text-sm ${sure ? "font-medium" : ""}`}>{verdict}.</p>
          </li>
        );
      })}
    </ol>
  );
}
