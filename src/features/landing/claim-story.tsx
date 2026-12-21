"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import seal from "@/assets/seal.webp";
import { cn } from "@/lib/utils";

export type StoryEntry = { id: string; when: string; kind: string; text: string };
export type Step = { title: string; body: string; quotes: { entry: string; quote: string }[] };
export type Gap = { item: string; happened: string; days: number };

/** The step where the gap is listed, and the step where a person approves the letter. */
const LISTED = 2, DECIDED = 3;

/** One claim, told by scrolling. The file stays in view and the words that matter light up. */
export function ClaimStory({ entries, steps, gap }: { entries: StoryEntry[]; steps: Step[]; gap: Gap }) {
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const seen = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setAt(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    list.current?.querySelectorAll("[data-step]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);

  return (
    <div className="grid gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <ol ref={list}>
        {steps.map((s, i) => (
          <li key={s.title} data-step={i} aria-current={i === at ? "step" : undefined} className="flex flex-col justify-center py-10 lg:min-h-[64vh] lg:py-0">
            <h3 className={cn("max-w-md font-serif text-3xl leading-tight font-medium text-balance transition-colors duration-500 md:text-4xl", i !== at && "lg:text-muted-foreground")}>{s.title}</h3>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-pretty text-muted-foreground">{s.body}</p>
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
      </ol>

      <div aria-hidden className="hidden lg:block">
        <div className="sticky top-0 flex h-screen items-center">
          <div className="relative w-full">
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
            {at >= LISTED && <div className="absolute -right-4 -bottom-24 w-88 xl:-right-10"><GapSlip gap={gap} sealed={at >= DECIDED} /></div>}
          </div>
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
