"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import seal from "@/assets/seal.webp";
import { cn } from "@/lib/utils";

export type StoryEntry = { id: string; when: string; kind: string; text: string };
export type Step = { title: string; body: string; quotes: { entry: string; quote: string }[] };
export type Gap = { item: string; happened: string; days: number };

/** The step where the gap is listed, and the step where a person approves the letter. */
const LISTED = 2, DECIDED = 3;
const STEP_MS = 5000;

/** One claim in four steps. It plays by itself while it is on the screen. A click starts it from that step. */
export function ClaimStory({ entries, steps, gap }: { entries: StoryEntry[]; steps: Step[]; gap: Gap }) {
  // The turn grows on each click, so that a click on the open step starts its time again.
  const [now, setNow] = useState({ at: 0, turn: 0 });
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { at } = now;
  const run = playing && seen;

  useEffect(() => {
    // Below lg every step shows its own piece, and with reduced motion nothing plays.
    const wide = matchMedia("(min-width: 64rem) and (prefers-reduced-motion: no-preference)");
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting && wide.matches), { threshold: 0.4 });
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setNow((n) => ({ at: (n.at + 1) % steps.length, turn: n.turn + 1 })), STEP_MS);
    return () => clearTimeout(t);
  }, [now.turn, run, steps.length]);

  return (
    <div ref={box} className="grid items-center gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <ol className="lg:divide-y">
        {steps.map((s, i) => (
          <li key={s.title} aria-current={i === at ? "step" : undefined} className="relative py-8 lg:py-6">
            {i === at && (
              <span aria-hidden className="absolute inset-y-6 -left-5 hidden w-0.5 overflow-hidden rounded-full bg-border lg:block">
                <span key={now.turn} className={cn("block size-full origin-top bg-foreground", run && "step-fill")} style={{ animationDuration: `${STEP_MS}ms` }} />
              </span>
            )}
            <h3 className={cn("font-serif text-3xl leading-tight font-medium text-balance transition-colors duration-300", i !== at && "lg:text-muted-foreground")}>
              <button type="button" onClick={() => setNow((n) => ({ at: i, turn: n.turn + 1 }))} className="rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:after:absolute lg:after:inset-0 lg:after:cursor-pointer">{s.title}</button>
            </h3>
            <p className="mt-2 text-[17px] leading-relaxed text-pretty text-muted-foreground">{s.body}</p>
            {/* A phone has no room for the file beside the text, so each step carries its own piece. */}
            <div className="mt-6 lg:hidden">
              {i >= LISTED ? <GapSlip gap={gap} sealed={i >= DECIDED} /> : (
                <div className="paper rounded-lg border p-4 shadow-sm">
                  {entries.filter((e) => s.quotes.some((q) => q.entry === e.id)).map((e) => <Entry key={e.id} entry={e} quote={s.quotes.find((q) => q.entry === e.id)?.quote} />)}
                </div>
              )}
            </div>
          </li>
        ))}
        <li className="hidden border-0! lg:block motion-reduce:hidden">
          <button type="button" onClick={() => setPlaying(!playing)} className="inline-flex h-9 items-center gap-2 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            {playing ? <Pause aria-hidden className="size-3.5" /> : <Play aria-hidden className="size-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
        </li>
      </ol>

      <div aria-hidden className="hidden lg:block">
        <div className="relative">
          <span className="paper absolute inset-0 rotate-[1.6deg] rounded-xl border opacity-70 shadow-md" />
          <div className="paper relative rounded-xl border px-9 pt-7 pb-9 shadow-(--shadow-sheet)">
            <p className="flex justify-between border-b pb-3 text-sm text-muted-foreground"><span>Claim C-0412, smoke damage</span><span>Synthetic</span></p>
            <div className="mt-2">
              {entries.map((e) => {
                const q = steps[at].quotes.find((x) => x.entry === e.id)?.quote;
                return <Entry key={e.id} entry={e} quote={q} dim={!q} />;
              })}
            </div>
          </div>
          {at >= LISTED && <div className="absolute -right-4 -bottom-20 w-88"><GapSlip gap={gap} sealed={at >= DECIDED} /></div>}
        </div>
      </div>
    </div>
  );
}

function Entry({ entry, quote, dim }: { entry: StoryEntry; quote?: string; dim?: boolean }) {
  const start = quote ? entry.text.indexOf(quote) : -1;
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 py-3">
      <span className="pt-1 text-xs text-muted-foreground tabular-nums">{entry.when}<br />{entry.kind}</span>
      <p className={cn("font-serif text-lg leading-snug transition-colors duration-500", dim && "text-muted-foreground")}>
        {start < 0 ? entry.text : (
          <>
            {entry.text.slice(0, start)}
            <mark key={quote} className="ink-in rounded-sm box-decoration-clone px-0.5 text-foreground">{quote}</mark>
            {entry.text.slice(start + quote!.length)}
          </>
        )}
      </p>
    </div>
  );
}

function GapSlip({ gap, sealed }: { gap: Gap; sealed: boolean }) {
  return (
    <div className="land relative rounded-lg border bg-card p-5 shadow-xl">
      <p className="text-lg font-semibold">{gap.item}</p>
      <p className="text-sm text-muted-foreground">{gap.happened}</p>
      <p className={cn("mt-3 text-[15px] font-medium", sealed ? "text-mint-ink" : "text-amber-ink")}>{sealed ? "Letter approved, not sent" : `${gap.days} days, no letter`}</p>
      {sealed && <Image src={seal} alt="" unoptimized className="press absolute -top-5 -right-4 size-20 drop-shadow-md" />}
    </div>
  );
}
