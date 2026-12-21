import { keepIds, RunRequestSchema, STEPS, type RunEvent, type RunResult, type StepId } from "@/contract";
import { addRun, getClaim } from "@/db/queries";
import { getModel, runClaim } from "@/engine";
import { checkAccess } from "@/lib/access";

export const maxDuration = 300;

/** Milliseconds a replay spends on each step. The total is 6 seconds. */
const REPLAY_MS: Record<StepId, number> = { pull: 400, mask: 400, split: 400, extract: 2400, verify: 600, link: 1200, sort: 600 };

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

/** Sends the stored run again, with real counts from it. No model call. */
async function replay(result: RunResult, emit: (e: RunEvent) => void, signal: AbortSignal) {
  const events = result.items.flatMap((i) => i.events);
  const detail: Record<StepId, string> = {
    pull: `${result.stats.entries} entries`,
    mask: "Names and contacts hidden",
    split: `${result.stats.windows} ${result.stats.windows === 1 ? "window" : "windows"}`,
    extract: `${events.length} events`,
    verify: `${result.stats.droppedQuotes} quotes dropped`,
    link: `${result.items.length} items`,
    sort: `${result.items.filter((i) => i.tray === "needs_letter").length} need a letter`,
  };
  emit({ type: "start", runId: result.id, claimId: result.claimId, replay: true });
  for (const { id } of STEPS) {
    emit({ type: "step", step: id, status: "running", detail: detail[id] });
    if (id === "extract") {
      for (const e of events) {
        await sleep(REPLAY_MS.extract / (events.length + 1), signal);
        emit({ type: "found", entryId: e.entryId, kind: e.kind, quote: e.quote });
      }
      await sleep(REPLAY_MS.extract / (events.length + 1), signal);
    } else await sleep(REPLAY_MS[id], signal);
    emit({ type: "step", step: id, status: "done", detail: detail[id] });
  }
  emit({ type: "finish", result });
}

export async function POST(req: Request) {
  const body = RunRequestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "The request is not valid." }, { status: 400 });
  const { claimId, mode } = body.data;
  const record = await getClaim(claimId);
  if (!record) return Response.json({ error: "This claim does not exist." }, { status: 404 });

  let work: (emit: (e: RunEvent) => void, signal: AbortSignal) => Promise<void>;
  if (mode === "replay") {
    if (!record.run) return Response.json({ error: "This claim has no saved run to replay." }, { status: 404 });
    const saved = record.run;
    work = (emit, signal) => replay(saved, emit, signal);
  } else {
    const denied = checkAccess(req);
    if (denied) return denied;
    const model = getModel();
    if (!model) return Response.json({ error: "Live runs are not available here. Set ANTHROPIC_API_KEY on the server, or run the app on a machine with the claude command." }, { status: 503 });
    work = async (emit, signal) => {
      const run = await runClaim(record.file, { model, onEvent: emit, signal });
      const result = { ...run, items: keepIds(run.items, record.run?.items ?? []) };
      if (!result.errors.length) {
        try {
          await addRun(result);
        } catch {
          emit({ type: "error", message: "The run finished but could not be saved." });
        }
      }
      emit({ type: "finish", result });
    };
  }

  const ac = new AbortController();
  req.signal.addEventListener("abort", () => ac.abort(), { once: true });
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        const emit = (e: RunEvent) => {
          if (!ac.signal.aborted) controller.enqueue(enc.encode(`${JSON.stringify(e)}\n`));
        };
        try {
          await work(emit, ac.signal);
        } catch (e) {
          if (ac.signal.aborted) return;
          console.error("Run failed:", e);
          emit({ type: "error", message: "The run failed. The server log has the detail." });
        }
        if (!ac.signal.aborted) controller.close();
      },
      // The client went away. This stops the model calls too.
      cancel: () => ac.abort(),
    }),
    { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } },
  );
}
