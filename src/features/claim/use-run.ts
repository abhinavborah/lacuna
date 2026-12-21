"use client";

import { useCallback, useReducer, useRef } from "react";
import { useRouter } from "next/navigation";
import type { RunEvent } from "@/contract";
import { api } from "@/lib/api";
import { IDLE, reduceRun, startRun, type RunState } from "./run-state";
import { readRunStream } from "./stream";

type Action = { type: "begin"; replay: boolean } | { type: "event"; event: RunEvent } | { type: "fail"; message: string } | { type: "reset" };

const reducer = (s: RunState, a: Action): RunState =>
  a.type === "begin" ? startRun(a.replay) : a.type === "event" ? reduceRun(s, a.event) : a.type === "fail" ? { ...s, phase: "error", error: a.message } : { ...IDLE, replay: s.replay };

/** Starts a run, reads its stream and refreshes the page when it ends. */
export function useRun(claimId: string) {
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, IDLE);
  const reader = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const token = useRef(0);
  const last = useRef<"live" | "replay">("live");

  const run = useCallback(
    async (mode: "live" | "replay") => {
      last.current = mode;
      const mine = ++token.current;
      const live = () => token.current === mine;
      dispatch({ type: "begin", replay: mode === "replay" });
      let finished = false;
      try {
        const res = await api("/api/run", { claimId, mode });
        if (!res.body) throw new Error("The run sent no data.");
        reader.current = res.body.getReader();
        if (!live()) return void reader.current.cancel();
        await readRunStream(reader.current, (event) => {
          if (event.type === "finish") finished = true;
          if (live()) dispatch({ type: "event", event });
        });
        if (!live()) return;
        if (!finished) throw new Error("The run ended before it gave a result.");
        router.refresh();
      } catch (e) {
        if (live()) dispatch({ type: "fail", message: e instanceof Error ? e.message : "The run failed." });
      } finally {
        if (live()) reader.current = null;
      }
    },
    [claimId, router],
  );

  const cancel = useCallback(() => {
    token.current++;
    void reader.current?.cancel();
    dispatch({ type: "reset" });
  }, []);

  return { state, start: run, retry: () => run(last.current), cancel };
}
