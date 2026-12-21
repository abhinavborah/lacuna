"use client";

import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import merchant from "@/assets/holbein-merchant.webp";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatDate, formatMoney } from "@/contract/labels";
import type { RunResult } from "@/contract";
import type { ClaimRecord } from "@/db/queries";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DecisionPanel } from "@/features/decide/decision-panel";
import { ClaimFile, type EntryFocus } from "./claim-file";
import { ItemList } from "./item-list";
import { entryIdsOf } from "./map-model";
import { RunPanel } from "./run-panel";
import { useRun } from "./use-run";

function sourceLine(run: RunResult, replay: boolean) {
  if (replay) return "Replay of a saved run.";
  if (run.mode === "example") return "Example result, written by hand.";
  return "";
}

/** Model, date and cost of the run, for a tooltip. The reader does not need them to decide. */
function runDetails(run: RunResult) {
  const s = run.stats;
  return [run.model, formatDate(run.finishedAt), `${s.droppedQuotes} dropped quotes`, s.costUsd !== null && formatMoney(s.costUsd)].filter(Boolean).join(", ");
}

export function ClaimView({ record }: { record: ClaimRecord }) {
  const { file, run, items, decisions } = record;
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const { state, start, retry, cancel } = useRun(file.id);
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<EntryFocus | null>(null);
  const [fileOpen, setFileOpen] = useState(false);
  // Below md the list starts closed, so the open item and its action show first.
  const [listOpen, setListOpen] = useState(false);

  const wanted = params.get("item");
  const selected = items.find((i) => i.id === wanted) ?? items.find((i) => i.tray === "needs_letter") ?? items[0] ?? null;
  const detail = useRef<HTMLDivElement>(null);
  const select = (id: string) => {
    router.replace(`${path}?item=${encodeURIComponent(id)}`, { scroll: false });
    // Below the wide layout the open item sits under the list.
    if (matchMedia("(max-width: 767px)").matches) {
      setListOpen(false);
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start", behavior: "instant" }));
    }
  };
  const openEntry = (entryId: string, quote: string | null) => {
    setQuery("");
    setFileOpen(true);
    setFocus((f) => ({ entryId, quote, nonce: (f?.nonce ?? 0) + 1 }));
  };
  const quoteOf = (entryId: string) => {
    if (!selected) return null;
    return selected.events.find((e) => e.entryId === entryId)?.quote ?? selected.letterLinks.find((l) => l.entryId === entryId)?.quote ?? null;
  };

  const running = state.phase === "running";
  const busy = running ? { disabled: true } : {};
  const textLink = "rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

  return (
    <>
      <PageHeader title={file.title} actions={<Button variant="outline" data-tour="file" onClick={() => (setFocus(null), setFileOpen(true))}>Open the claim file</Button>}>
        <span className="tabular-nums">
          {file.id}, {file.state}, {file.status}. Loss on {formatDate(file.lossDate)}. {file.entries.length} entries in the file.
        </span>
      </PageHeader>
      <div className="flex min-w-0 flex-col gap-6 px-4 pb-10 md:px-8">
          {(running || state.phase === "error") && <RunPanel state={state} onCancel={cancel} onRetry={retry} />}
          {run ? (
            <div className="grid items-start gap-6 md:grid-cols-[15rem_minmax(0,1fr)] 2xl:grid-cols-[18rem_minmax(0,1fr)]">
              <section aria-label="Items" data-tour="items" className="min-w-0 md:-ml-3">
                <button
                  type="button"
                  aria-expanded={listOpen}
                  aria-controls="item-list"
                  onClick={() => setListOpen((o) => !o)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
                >
                  <span className="min-w-0">
                    <span className="block text-xs text-muted-foreground">{items.length} items, tap to change</span>
                    <span className="block truncate font-medium">{selected?.name ?? "Choose an item"}</span>
                  </span>
                  <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", listOpen && "rotate-180")} />
                </button>
                <div id="item-list" className={cn("mt-2 md:mt-0 md:block", listOpen ? "block" : "hidden")}>
                  <ItemList items={items} selectedId={selected?.id ?? null} onSelect={select} />
                  <p className="mt-4 border-t px-3 pt-3 text-xs leading-relaxed text-muted-foreground tabular-nums" role="status">
                    Lacuna counts days to {formatDate(file.runDate)}. The synthetic file sets this date, not today. {state.phase === "finished" && !running ? "Finished. " : ""}
                    {sourceLine(run, state.replay && state.phase === "finished")}
                  </p>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 px-3 pt-2 text-xs">
                    <button type="button" className={textLink} title={run.mode === "example" ? undefined : `Last run: ${runDetails(run)}`} onClick={() => start("live")} {...busy}>Read again</button>
                    <button type="button" className={textLink} onClick={() => start("replay")} {...busy}>Replay the last run</button>
                  </p>
                </div>
              </section>
              <div ref={detail} className="min-w-0 scroll-mt-4 rounded-xl border bg-card shadow-(--shadow-sheet)">
                <DecisionPanel claim={file} runId={run.id} items={items} decisions={decisions} selectedItemId={selected?.id ?? null} onSelectItem={select} onOpenEntry={(id) => openEntry(id, quoteOf(id))} />
              </div>
            </div>
          ) : (
            !running && (
              <section className="grid items-center gap-6 rounded-xl border bg-card p-5 sm:grid-cols-[13rem_1fr]">
                <Image src={merchant} alt="" className="w-52 rounded-lg" />
                <div className="flex flex-col items-start gap-3">
                <h2 className="text-lg font-semibold">No result yet</h2>
                <p className="max-w-prose text-sm text-muted-foreground">Lacuna reads the claim file, finds each request, answer and letter, and shows how they join.</p>
                <Button onClick={() => start("live")} {...busy}>Read this claim</Button>
                </div>
              </section>
            )
          )}
      </div>
      <Sheet open={fileOpen} onOpenChange={setFileOpen}>
        <SheetContent className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          <SheetTitle className="sr-only">Claim file</SheetTitle>
          <ClaimFile claim={file} query={query} onQuery={setQuery} marked={selected ? entryIdsOf(selected) : new Set()} focus={focus} />
        </SheetContent>
      </Sheet>
    </>
  );
}
