import { sum, type LetterTest } from "./letter-tests";

/** One line per test, oldest first: which engine ran, the ready letters of each method, and what the test says. */
export function TestHistory({ tests }: { tests: LetterTest[] }) {
  const rows = [...tests].reverse();
  if (rows.length < 2) return null;
  return (
    <section aria-label="Tests so far" className="flex max-w-6xl flex-col gap-3">
      <h2 className="text-sm font-medium text-muted-foreground">Each test used 12 claims the engine had never seen. A plan was written before each one.</h2>
      <ol className={`m-0 grid list-none gap-3 p-0 sm:grid-cols-2 ${rows.length > 2 ? "lg:grid-cols-3" : ""}`}>
        {rows.map((t) => {
          const l = sum(t.data.lacuna.ready);
          const p = sum(t.data.plain.ready);
          const sure = t.data.paired.p < 0.05;
          const verdict = !sure ? "No clear winner" : l > p ? `${t.engine} ahead` : "Plain prompt ahead";
          return (
            <li key={t.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{t.label.replace(" (newest)", "")}</span>
                <span className="text-sm text-muted-foreground">{t.engine}</span>
              </div>
              <div className="flex items-baseline gap-4 text-sm">
                <span>Lacuna <span className="text-lg font-medium tabular-nums">{l}</span></span>
                <span>Plain prompt <span className="text-lg font-medium tabular-nums">{p}</span></span>
                <span className="text-muted-foreground">of {t.data.lacuna.itemRuns}</span>
              </div>
              <p className={`m-0 text-sm ${sure ? "font-medium" : ""}`}>{verdict}. p = {t.data.paired.p < 0.001 ? "< 0.001" : t.data.paired.p.toFixed(3)}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
