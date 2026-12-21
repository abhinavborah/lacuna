"use client";

import { useState } from "react";
import Image from "next/image";
import merchant from "@/assets/holbein-merchant.webp";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatDate, formatMoney } from "@/contract/labels";
import type { RunResult } from "@/contract";
import type { ClaimRecord } from "@/db/queries";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { DecisionPanel } from "@/features/decide/decision-panel";
import { cn } from "@/lib/utils";
import { ClaimFile, type EntryFocus } from "./claim-file";
import { ClaimMap } from "./claim-map";
import { entryIdsOf } from "./map-model";
import { RunPanel } from "./run-panel";
import { useRun } from "./use-run";

function sourceLine(run: RunResult, replay: boolean) {
  if (replay) return "Replay of a saved run";
  if (run.mode === "example") return "Example result, written by hand";
  const s = run.stats;
  return [run.model, formatDate(run.finishedAt), `${s.entries} entries`, `${s.droppedQuotes} dropped quotes`, s.costUsd !== null && formatMoney(s.costUsd)].filter(Boolean).join(", ");
}

export function ClaimView({ record }: { record: ClaimRecord }) {
  const { file, run, items, decisions } = record;
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const { state, start, retry, cancel } = useRun(file.id);
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<EntryFocus | null>(null);
  const [view, setView] = useState<"map" | "file">("map");

  const wanted = params.get("item");
  const selected = items.find((i) => i.id === wanted) ?? null;
  const select = (id: string) => router.replace(`${path}?item=${encodeURIComponent(id)}`, { scroll: false });
  const openEntry = (entryId: string, quote: string | null) => {
    setQuery("");
    setView("file");
    setFocus((f) => ({ entryId, quote, nonce: (f?.nonce ?? 0) + 1 }));
  };
  const quoteOf = (entryId: string) => {
    if (!selected) return null;
    return selected.events.find((e) => e.entryId === entryId)?.quote ?? selected.letterLinks.find((l) => l.entryId === entryId)?.quote ?? null;
  };

  const running = state.phase === "running";
  const busy = running ? { disabled: true } : {};
  const buttons = (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => start("live")} {...busy}>
        Read this claim
      </Button>
      {run && (
        <Button variant="outline" onClick={() => start("replay")} {...busy}>
          Replay last run
        </Button>
      )}
    </div>
  );

  return (
    <>
      <PageHeader title={file.title}>
        <span className="tabular-nums">
          {file.id}, {file.state}, {file.status}. Loss on {formatDate(file.lossDate)}. Days are counted to {formatDate(file.runDate)}.
        </span>
      </PageHeader>
      <div className="flex gap-1 px-4 pb-3 md:px-8 xl:hidden" role="group" aria-label="Show">
        {(["map", "file"] as const).map((v) => (
          <Button key={v} variant={view === v ? "default" : "outline"} size="sm" aria-pressed={view === v} onClick={() => setView(v)}>
            {v === "map" ? "Map" : "Claim file"}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-10 md:px-8 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <div className={cn("flex min-w-0 flex-col gap-6", view === "file" && "hidden xl:flex")}>
          {(running || state.phase === "error") && <RunPanel state={state} onCancel={cancel} onRetry={retry} />}
          {run ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground tabular-nums" role="status">
                  {state.phase === "finished" && !running ? "Finished. " : ""}
                  {sourceLine(run, state.replay && state.phase === "finished")}
                </p>
                {buttons}
              </div>
              <section aria-labelledby="map-title" className="flex flex-col gap-3">
                <h2 id="map-title" className="sr-only">
                  Request, answer and letter
                </h2>
                <div tabIndex={0} aria-label="Map of items" className={cn("min-w-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 xl:overflow-y-auto", selected ? "xl:max-h-[40vh]" : "xl:max-h-[calc(100vh-17rem)]")}>
                  <ClaimMap items={items} selectedId={selected?.id ?? null} onSelect={select} onOpenEntry={(id, entryId, quote) => (select(id), openEntry(entryId, quote))} />
                </div>
              </section>
            </>
          ) : (
            !running && (
              <section className="grid items-center gap-6 rounded-xl border bg-card p-5 sm:grid-cols-[13rem_1fr]">
                <Image src={merchant} alt="" className="w-52 rounded-lg" />
                <div className="flex flex-col items-start gap-3">
                <h2 className="text-lg font-semibold">No result yet</h2>
                <p className="max-w-prose text-sm text-muted-foreground">Reading the claim finds each request, each answer and each letter, and shows how they join.</p>
                {buttons}
                </div>
              </section>
            )
          )}
          {run && <div className="rounded-xl border bg-card shadow-(--shadow-sheet)"><DecisionPanel claim={file} runId={run.id} items={items} decisions={decisions} selectedItemId={selected?.id ?? null} onSelectItem={select} onOpenEntry={(id) => openEntry(id, quoteOf(id))} /></div>}
        </div>
        <div className={cn("min-w-0 xl:sticky xl:top-4 xl:flex xl:h-[calc(100vh-2rem)] xl:flex-col", view === "map" && "hidden xl:flex")}>
          <ClaimFile claim={file} query={query} onQuery={setQuery} marked={selected ? entryIdsOf(selected) : new Set()} focus={focus} />
        </div>
      </div>
    </>
  );
}
