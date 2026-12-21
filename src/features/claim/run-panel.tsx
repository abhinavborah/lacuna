"use client";

import { STEPS } from "@/contract";
import { Button } from "@/components/ui/button";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { KIND_LABEL } from "./map-model";
import type { RunState } from "./run-state";

const STATUS_TEXT = { running: "Running", done: "Done", failed: "Failed" } as const;
const MAX_FOUND = 40;

/** Live steps and the quotes as they are found. Shown only while a run is going, or when it failed. */
export function RunPanel({ state, onCancel, onRetry }: { state: RunState; onCancel: () => void; onRetry: () => void }) {
  const shown = state.found.slice(-MAX_FOUND);
  return (
    <section aria-labelledby="run-title" className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="run-title" className="text-base font-semibold">
          {state.replay ? "Replay of a saved run" : "Reading the claim"}
        </h2>
        {state.phase === "running" && (
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      {state.replay && <p className="mt-1 text-sm text-muted-foreground">This shows a run that was saved before. Nothing is read again.</p>}
      <ol className="mt-3 flex flex-col gap-2" aria-live="polite">
        {STEPS.map((s) => {
          const st = state.steps[s.id];
          return (
            <li key={s.id} className="text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className={st ? "font-medium" : "text-muted-foreground"}>{s.label}</span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {st?.status === "running" && <Spinner className="size-3.5" />}
                  {st ? STATUS_TEXT[st.status] : "Waiting"}
                </span>
              </div>
              {st && <p className="text-muted-foreground tabular-nums">{st.detail}</p>}
              {st?.status === "running" && st.progress !== undefined && (
                <Progress value={Math.round(st.progress * 100)} className="mt-1">
                  <ProgressLabel className="sr-only">{s.label}</ProgressLabel>
                  <ProgressValue className="sr-only" />
                </Progress>
              )}
            </li>
          );
        })}
      </ol>
      {state.phase === "error" && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <p>{state.error ?? "The run failed."}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {state.found.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-medium tabular-nums">Quotes found: {state.found.length}</h3>
          <ul className="mt-2 flex max-h-56 flex-col gap-2 overflow-y-auto">
            {shown.map((f, n) => (
              <li key={`${f.entryId}-${state.found.length - shown.length + n}`} className="text-sm">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {f.entryId}, {KIND_LABEL[f.kind as keyof typeof KIND_LABEL] ?? f.kind}
                </span>
                <q className="block font-serif text-base leading-snug break-words">{f.quote}</q>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
