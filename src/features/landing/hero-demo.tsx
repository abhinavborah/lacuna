"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, ClipboardPaste, Inbox, MousePointer2, Pause, Play, ScrollText } from "lucide-react";
import seal from "@/assets/seal.webp";
import type { ClaimFile, Item } from "@/contract";
import { ItemList } from "@/features/claim/item-list";
import { ItemTrail } from "@/features/decide/item-trail";
import { cn } from "@/lib/utils";

const STEPS = [
  ["Find the refusal", "Find"],
  ["Write the letter", "Write"],
  ["A person approves", "Approve"],
];
type Frame = { step: number; other?: boolean; fits?: boolean; to: "row" | "act" | "fits" | "rest"; lead: number; ms: number };
/** Each frame waits for `lead`, moves the pointer to `to`, clicks at the end, and the next frame shows the result. */
const FRAMES: Frame[] = [
  { step: 0, other: true, to: "row", lead: 900, ms: 2500 },
  { step: 0, to: "act", lead: 2600, ms: 4200 },
  { step: 1, to: "fits", lead: 2200, ms: 3800 },
  { step: 1, fits: true, to: "act", lead: 500, ms: 2000 },
  { step: 2, fits: true, to: "rest", lead: 700, ms: 5000 },
];
/** Where the demo jumps for each step. */
const START = [1, 2, 4];
const NAV = [["Worklist", Inbox], ["Add a claim", ClipboardPaste], ["Record", ScrollText]] as const;
const none = () => {};

/** The claim page itself, playing one item from the refusal to the approved letter. The window is a picture, so nothing in it takes focus. */
export function HeroDemo({ claim, items, itemId, letter, provision, entryCount }: { entryCount: number; claim: ClaimFile; items: Item[]; itemId: string; letter: string; provision: string }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [click, setClick] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const { step, other, fits } = FRAMES[frame];

  useEffect(() => {
    if (!playing || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { to, lead, ms } = FRAMES[frame];
    const move = () => {
      const box = stage.current!.getBoundingClientRect();
      const r = stage.current!.querySelector(to === "row" ? `[data-item="${itemId}"]` : `[data-to="${to}"]`)?.getBoundingClientRect();
      if (r?.width) setPointer({ x: r.left - box.left + r.width * 0.6, y: r.top - box.top + r.height * 0.55 });
    };
    const timers = [setTimeout(move, lead), setTimeout(() => setClick(to !== "rest"), ms - 260), setTimeout(() => { setClick(false); setFrame((frame + 1) % FRAMES.length); }, ms)];
    return () => timers.forEach(clearTimeout);
  }, [frame, playing, itemId]);

  const main = items.find((i) => i.id === itemId)!;
  const item = other ? items.find((i) => i.tray === "needs_letter")! : main;
  const shown = step === 2 ? items.map((i) => (i.id === itemId ? { ...i, tray: "letter_sent" as const } : i)) : items;

  return (
    <div>
      <div className="flex items-center justify-between gap-1 pb-3 text-white">
        <ol className="flex min-w-0 gap-1 rounded-full bg-ink/70 p-1 backdrop-blur-sm md:gap-2">
          {STEPS.map(([long, short], n) => (
            <li key={long}>
              <button
                type="button"
                aria-current={n === step ? "step" : undefined}
                onClick={() => { setClick(false); setFrame(START[n]); }}
                className={cn("flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium outline-none transition-colors hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60 md:px-4", n === step && "bg-white text-foreground hover:bg-white")}
              >
                <span className="tabular-nums opacity-60">{n + 1}</span>
                <span className="md:hidden">{short}</span>
                <span className="hidden md:inline">{long}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" aria-label={playing ? "Pause the demo" : "Play the demo"} onClick={() => setPlaying(!playing)} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/70 backdrop-blur-sm motion-reduce:hidden outline-none transition-colors hover:bg-ink focus-visible:ring-3 focus-visible:ring-white/60">
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>

      <p className="sr-only">A demo of the claim page. The adjuster refused the {main.name.toLowerCase()} by phone and no letter followed. A letter is written from the reason in the file and the words of the policy, and a supervisor approves it.</p>
      <div ref={stage} inert className="relative grid h-[47rem] overflow-hidden rounded-xl bg-card text-foreground shadow-2xl ring-1 ring-black/10 select-none md:h-[45rem] md:grid-cols-[16rem_minmax(0,1fr)] lg:h-[38rem] xl:h-[36rem] xl:grid-cols-[12rem_17rem_minmax(0,1fr)]">
        <div className="hidden bg-muted p-3 xl:block">
          <p className="flex items-center gap-2 px-1.5 pt-1 pb-4 font-serif text-xl font-medium"><Image src={seal} alt="" unoptimized className="size-8" />Lacuna</p>
          {NAV.map(([label, Icon], n) => (
            <p key={label} className={cn("flex h-9 items-center gap-2 rounded-lg px-2 text-sm", n === 0 ? "bg-secondary font-medium" : "text-muted-foreground")}><Icon className="size-4" strokeWidth={1.6} />{label}</p>
          ))}
        </div>
        <div className="hidden min-h-0 overflow-hidden border-r p-3 [mask-image:linear-gradient(#000_calc(100%-3rem),transparent)] md:block xl:border-l">
          <p className="px-3 pt-2 font-serif text-lg leading-tight font-medium whitespace-nowrap">{claim.title}</p>
          <p className="px-3 pt-1 pb-3 text-sm text-muted-foreground">{entryCount} entries read</p>
          <ItemList items={shown} selectedId={item.id} onSelect={none} />
        </div>
        <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_16rem] lg:grid-rows-1">
          {step === 0 ? (
            <div key={item.id} className="rise overflow-hidden p-5 md:p-7">
              <p className="pb-6 font-serif text-3xl leading-tight font-medium">{item.name}</p>
              <ItemTrail claim={claim} item={item} onOpenEntry={none} />
            </div>
          ) : (
            <div key="letter" className="relative overflow-hidden bg-muted p-4 md:p-6">
              <div className="land paper min-h-full rounded-md bg-card px-5 py-5 shadow-(--shadow-sheet) md:px-8">
                <p className="border-b pb-3 text-xs text-muted-foreground">Claim {claim.id}. {claim.title}</p>
                <p className="mt-4 font-serif text-sm leading-relaxed whitespace-pre-wrap md:text-[15px]">{letter}</p>
                {/* In the flow, so the seal never covers the text. */}
                {step === 2 && <Image src={seal} alt="" unoptimized className="press mt-2 ml-auto size-20 md:size-24" />}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-5 border-t bg-card p-5 lg:border-t-0 lg:border-l md:p-6">
            <div key={step} className="rise text-sm">
              {step === 0 && <><p className="font-semibold text-amber-ink">Refused, but not in writing</p><p className="mt-1 text-muted-foreground">The letter may be late. Ask counsel.</p></>}
              {step === 1 && (
                <ul className="flex flex-col gap-3">
                  <Done title="Reason">in the adjuster&rsquo;s own words</Done>
                  <Done title="Right to a review">with the address</Done>
                  <li data-to="fits" className="flex gap-2.5">
                    <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors", fits && "border-primary bg-primary text-primary-foreground")}>{fits && <Check className="size-3" strokeWidth={3} />}</span>
                    <span><span className="block font-medium">This provision fits</span><span className="text-muted-foreground">{provision}</span></span>
                  </li>
                </ul>
              )}
              {step === 2 && <><p className="font-semibold text-mint-ink">Letter approved</p><p className="mt-1 text-muted-foreground">It is on the record, with the words and the entry it rests on.</p></>}
            </div>
            {step < 2 && (
              <p data-to="act" className={cn("grid h-11 place-items-center rounded-lg bg-primary text-[15px] font-medium text-primary-foreground transition duration-150", step === 1 && !fits && "opacity-40", click && FRAMES[frame].to === "act" && "scale-[0.97]")}>{step === 0 ? "Write the letter" : "Approve letter"}</p>
            )}
          </div>
        </div>
        <span data-to="rest" className="absolute right-[24%] bottom-[14%] size-4" />
        {pointer && (
          <span className="absolute top-0 left-0 z-10 transition-transform duration-900 ease-[cubic-bezier(0.45,0,0.15,1)] motion-reduce:hidden" style={{ transform: `translate(${pointer.x}px, ${pointer.y}px)` }}>
            {click && <span className="absolute -top-4 -left-4 size-8 animate-ping rounded-full bg-foreground/25" />}
            <MousePointer2 className={cn("relative -mt-1 -ml-1 size-6 fill-foreground stroke-white drop-shadow-md transition-transform duration-150", click && "scale-[0.82]")} />
          </span>
        )}
      </div>
    </div>
  );
}

function Done({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-mint-ink" />
      <span><span className="block font-medium">{title}</span><span className="text-muted-foreground">{children}</span></span>
    </li>
  );
}
