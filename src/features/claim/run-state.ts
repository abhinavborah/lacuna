import type { RunEvent, StepId } from "@/contract";

export type StepState = { status: "running" | "done" | "failed"; detail: string; progress?: number };
export type Found = { entryId: string; kind: string; quote: string };

export type RunState = {
  phase: "idle" | "running" | "finished" | "error";
  replay: boolean;
  steps: Partial<Record<StepId, StepState>>;
  found: Found[];
  error: string | null;
};

export const IDLE: RunState = { phase: "idle", replay: false, steps: {}, found: [], error: null };
export const startRun = (replay: boolean): RunState => ({ ...IDLE, phase: "running", replay });

/** Folds one stream event into the state. */
export function reduceRun(s: RunState, e: RunEvent): RunState {
  switch (e.type) {
    case "start":
      return { ...s, replay: e.replay };
    case "step":
      return { ...s, steps: { ...s.steps, [e.step]: { status: e.status, detail: e.detail, progress: e.progress } } };
    case "found":
      return { ...s, found: [...s.found, { entryId: e.entryId, kind: e.kind, quote: e.quote }] };
    case "error":
      return { ...s, phase: "error", error: e.message };
    case "finish":
      return { ...s, phase: "finished" };
  }
}
