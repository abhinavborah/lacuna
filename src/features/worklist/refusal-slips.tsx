"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";

export type Slip = { href: string; quote: string; item: string; claim: string; days: number | null };

const SECONDS = 5;

/** Real words from the claim files, one paper slip at a time. It stops on hover, on focus and with the button. */
export function RefusalSlips({ slips }: { slips: Slip[] }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const stop = paused || held;

  useEffect(() => {
    if (stop || slips.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((n) => (n + 1) % slips.length), SECONDS * 1000);
    return () => clearInterval(t);
  }, [stop, slips.length]);

  const s = slips[at % slips.length];
  if (!s) return null;
  return (
    <section aria-label="Refusals in the files" className="relative w-80" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <span aria-hidden className="paper absolute inset-0 rotate-[4deg] rounded-lg opacity-60 shadow-lg" />
      <span aria-hidden className="paper absolute inset-0 -rotate-[2.5deg] rounded-lg opacity-85 shadow-lg" />
      <Link key={at} href={s.href} className="land paper group/slip relative flex min-h-40 flex-col justify-between gap-4 rounded-lg p-5 text-foreground shadow-xl outline-none focus-visible:ring-3 focus-visible:ring-white/70">
        <q className="line-clamp-3 font-serif text-xl leading-snug">{s.quote}</q>
        <span className="flex items-end justify-between gap-3 text-xs text-muted-foreground">
          <span>
            <span className="block text-sm font-semibold text-foreground">{s.item}</span>
            {s.claim}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-amber-ink">
            {s.days === null ? "No letter" : `${s.days} days, no letter`}
            <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 ease-out group-hover/slip:translate-x-1" />
          </span>
        </span>
      </Link>
      {slips.length > 1 && (
        <button type="button" onClick={() => setPaused((v) => !v)} aria-label={paused ? "Play the quotes" : "Pause the quotes"} className="absolute -right-10 bottom-0 grid size-7 place-items-center rounded-full bg-black/35 text-white/90 outline-none hover:bg-black/55 focus-visible:ring-3 focus-visible:ring-white/70 motion-reduce:hidden">
          {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
        </button>
      )}
    </section>
  );
}
