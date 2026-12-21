import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import seal from "@/assets/seal.webp";
import fire from "@/assets/turner-fire.webp";
import writer from "@/assets/terborch-writer.webp";
import { exampleClaim } from "@/data/example";
import { seedClaims } from "@/data";
import { savedRuns } from "@/runs";
import summary from "@/features/tests/summary.json";
import { ClaimStory, type Step } from "@/features/landing/claim-story";
import { HeroDemo } from "@/features/landing/hero-demo";
import { renderLetter } from "@/contract";
import { draftFromRules } from "@/engine/draft";
import { cn } from "@/lib/utils";

const EXAM = "https://consumerwatchdog.org/wp-content/uploads/2026/06/250696-State-Farm-General-Insurance-Company-07-31-25-Report.pdf";
const SHOWN = ["E4", "E12", "E55", "E64", "E70", "E140"];
const HERO = "C-0502";
const HERO_ITEM = "hall-bath-tile";
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const STEPS: Step[] = [
  { title: "The answer is no, on the phone", body: "Smoke damaged the home and the family of four had to leave. They call about meals. The adjuster says no and types a note. PH is the policyholder, and ALE is additional living expense.", quotes: [{ entry: "E12", quote: "Told PH meals with family are normal cost, not on ALE" }] },
  { title: "The only letter is about mattresses", body: "The family asks about the meals again and hears the same answer. Nobody writes it to them.", quotes: [{ entry: "E64", quote: "We are unable to pay for replacement of two mattresses" }, { entry: "E70", quote: "Same answer as before" }] },
  { title: "Lacuna lists the gap", body: "A model reads the file and must quote the line. Code finds no letter for the meals, so they go on the worklist.", quotes: [{ entry: "E12", quote: "Told PH meals with family are normal cost, not on ALE" }] },
  { title: "A supervisor decides", body: "Pay after all, correct the claim, ask counsel or approve a letter. Each decision goes on the record. This prototype sends nothing.", quotes: [{ entry: "E12", quote: "Told PH meals with family are normal cost, not on ALE" }] },
];

const WHO = [
  ["The model", "reads the file and copies the exact words. No quote, no row."],
  ["Code", "matches each no to a letter, counts the days and picks the list."],
  ["The supervisor", "makes every decision. Nothing is approved without a person."],
];

const button = "group/go inline-flex h-11 w-fit items-center gap-2 rounded-lg px-5 text-[15px] font-medium outline-none transition-transform duration-200 ease-out active:scale-[0.98] focus-visible:ring-3";
const arrow = "size-4 transition-transform duration-200 ease-out group-hover/go:translate-x-1";

export default function Landing() {
  const runs = savedRuns;
  const meals = runs.find((r) => r.claimId === "C-0412")!.items.find((i) => i.id === "meals")!;
  const hero = seedClaims.find((c) => c.id === HERO)!;
  const heroItems = runs.find((r) => r.claimId === HERO)!.items;
  const tile = heroItems.find((i) => i.id === HERO_ITEM)!;
  const wear = hero.policy.provisions.find((p) => p.id === "wear")!;
  const draft = draftFromRules(hero, [tile]);
  Object.assign(draft.sections[0], { provisionId: wear.id, provisionQuote: wear.text, application: "The crack and the grout over it were there before the leak, so this exclusion applies to the tile.", provisionFits: true });
  // A made up date for a made up claim. In the app a person types it.
  draft.timeLimit = draft.timeLimit.replace("[date]", "14 August 2028");
  // The browser needs only the entries that the demo shows.
  const heroEntries = new Set([tile, heroItems.find((i) => i.tray === "needs_letter")!].flatMap((i) => i.events.map((e) => e.entryId)));
  const heroClaim = { ...hero, entries: hero.entries.filter((e) => e.kind === "letter" || heroEntries.has(e.id)) };
  const entries = exampleClaim.entries.filter((e) => SHOWN.includes(e.id)).map((e) => ({ id: e.id, when: day.format(new Date(e.date)), kind: e.kind, text: e.text }));
  const { noletter, plain } = summary.methods;
  const { both, onlyNoletter, onlyPlain, neither } = summary.paired;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <div className="relative isolate px-5 pb-20 text-white md:px-10 md:pb-28">
        <div aria-hidden className="grain hero-fade absolute inset-x-0 top-0 bottom-0 -z-10 overflow-hidden bg-ink">
          <Image src={fire} alt="" priority sizes="100vw" className="drift size-full object-cover object-[55%_35%]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(23_24_28/0.8),rgb(23_24_28/0.62)_45%,rgb(23_24_28/0.05)_80%)]" />
        </div>
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 py-5">
          <Link href="/" className="group/logo flex items-center gap-2.5 rounded-md font-serif text-2xl font-medium outline-none focus-visible:ring-3 focus-visible:ring-white/60">
            <Image src={seal} alt="" unoptimized className="size-10 transition-transform duration-300 ease-out group-hover/logo:-rotate-12" />
            Lacuna
          </Link>
          <nav aria-label="Main" className="flex items-center gap-6 text-[15px] font-medium">
            <a href="#claim" className="hidden rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60 sm:block">How it works</a>
            <a href="#test" className="hidden rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60 sm:block">The test</a>
            <Link href="/worklist" className={cn(button, "h-10 bg-white px-4 text-foreground focus-visible:ring-white/60")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
          </nav>
        </header>
        <div id="main" className="mx-auto max-w-7xl">
          <div className="rise grid items-end gap-x-16 gap-y-6 pt-10 pb-10 md:pt-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <h1 className="font-serif text-5xl leading-[1.03] font-medium tracking-[-0.02em] text-balance md:text-6xl xl:text-7xl">Find the refusals that never got a letter</h1>
            <div>
              <p className="max-w-xl text-lg leading-relaxed text-pretty">Lacuna reads an insurance claim file, finds each time the adjuster said no, and shows which ones nobody put in writing.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/worklist" className={cn(button, "bg-white text-foreground focus-visible:ring-white/60")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
                <Link href={`/claims/${hero.id}?item=${HERO_ITEM}`} className="inline-flex h-11 items-center rounded-md text-[15px] font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60">Open this claim</Link>
              </div>
            </div>
          </div>
          <HeroDemo entryCount={hero.entries.length} claim={heroClaim} items={heroItems} itemId={HERO_ITEM} letter={renderLetter(draft, hero)} provision={`${wear.section}, ${wear.title}`} />
        </div>
      </div>

      <main>
        <section className="relative isolate px-5 py-20 md:px-10 md:py-28">
          <div aria-hidden className="page-wash absolute inset-x-0 top-0 -z-10 h-80" />
          <div className="mx-auto max-w-5xl">
            <p className="font-serif text-4xl leading-[1.25] font-medium text-pretty md:text-6xl md:leading-[1.2]">
              An adjuster says no on the phone, types a note, and the <span className="sr-only">letter</span>
              <span aria-hidden className="gap-in mx-1 inline-block h-[0.95em] w-[2.7em] translate-y-[0.16em] rounded-md border-2 border-dashed border-stamp" /> never goes out.
            </p>
            <div className="mt-14 grid gap-8 text-[17px] leading-relaxed text-muted-foreground md:grid-cols-2 md:gap-16">
              <p className="text-pretty">A <em className="font-serif text-lg text-foreground">lacuna</em> is a gap in a manuscript where words are missing. A letter check cannot find one, because it starts from the letters that somebody wrote.</p>
              <p className="text-pretty">California requires each denial in writing. An exam of one insurer, adopted in May 2026, alleged 24 instances of this failure in 220 sampled files. The company agreed with 20. <a href={EXAM} className="rounded-sm text-link underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">Read the exam</a></p>
            </div>
          </div>
        </section>

        <section id="claim" aria-label="One claim, from the call to the decision" className="overflow-x-clip frame px-5 py-12 md:px-10 lg:py-24">
          <div className="mx-auto max-w-7xl"><ClaimStory entries={entries} steps={STEPS} gap={{ item: meals.name, happened: meals.whatHappened, days: meals.days! }} /></div>
        </section>

        <section className="grain relative isolate overflow-hidden bg-ink text-white">
          <Painting src={writer} />
          <div className="relative px-5 pt-[26rem] pb-20 sm:pt-[34rem] md:px-10 lg:flex lg:min-h-[46rem] lg:w-1/2 lg:flex-col lg:justify-center lg:py-28">
            <h2 className="max-w-lg font-serif text-4xl leading-[1.08] font-medium text-balance md:text-6xl">The model reads. A person answers.</h2>
            <dl className="mt-10 max-w-lg divide-y divide-white/20 border-y border-white/20">
              {WHO.map(([who, what]) => (
                <div key={who} className="grid gap-1 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="font-semibold">{who}</dt>
                  <dd className="leading-relaxed text-white/85">{what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="test" className="px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-x-16 gap-y-6 lg:grid-cols-2 lg:items-end">
              <h2 className="font-serif text-4xl leading-[1.1] font-medium text-balance md:text-6xl">We count the gaps it leaves</h2>
              <p className="max-w-xl text-[17px] leading-relaxed text-pretty text-muted-foreground">We hid {noletter.n} refusals in {summary.claims.length} synthetic claims that were not used to write the prompts. Then we ran Lacuna and one strong plain prompt on the same files. Each stroke is one refusal.</p>
            </div>
            <div aria-hidden className="mt-14 flex h-28 justify-between md:h-40">
              {Array.from({ length: noletter.n }, (_, i) => (
                <span key={i} className={cn("stroke-in w-1 rounded-full md:w-2", i < both ? "bg-[#c9c4b8]" : i < both + onlyNoletter ? "bg-link" : i < both + onlyNoletter + onlyPlain ? "bg-foreground" : "border border-dashed border-amber-ink")} />
              ))}
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[15px]">
              <Key mark="bg-[#c9c4b8]">{both} found by both</Key>
              <Key mark="bg-link">{onlyNoletter} only by Lacuna</Key>
              {onlyPlain > 0 && <Key mark="bg-foreground">{onlyPlain} only by the plain prompt</Key>}
              <Key mark="border border-dashed border-amber-ink">{neither} missed by both</Key>
            </ul>
            <div className="mt-14 grid gap-x-16 gap-y-10 lg:grid-cols-2">
              <table className="w-full text-[15px] tabular-nums">
                <thead><tr className="border-b text-left text-muted-foreground"><th scope="col" className="py-2.5 font-medium"><span className="sr-only">Measure</span></th><th scope="col" className="py-2.5 text-right font-medium">Lacuna</th><th scope="col" className="py-2.5 text-right font-medium">Plain prompt</th></tr></thead>
                <tbody>
                  {[
                    ["Refusals found", `${noletter.found} of ${noletter.n}`, `${plain.found} of ${plain.n}`],
                    ["False rows", noletter.falseRowCount, plain.falseRowCount],
                    ["Model cost", `$${noletter.costUsd.toFixed(2)}`, `$${plain.costUsd.toFixed(2)}`],
                  ].map(([k, x, y]) => <tr key={k} className="border-b"><th scope="row" className="py-3 text-left font-normal">{k}</th><td className="py-3 text-right font-semibold">{x}</td><td className="py-3 text-right font-semibold">{y}</td></tr>)}
                </tbody>
              </table>
              <p className="max-w-xl text-[17px] leading-relaxed text-pretty">On this test the two are equal, and the plain prompt costs less. So the prompt is not the product. The letter check, the approval and the record are. <Link href="/tests" className="rounded-sm text-link underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">See the full test</Link></p>
            </div>
          </div>
        </section>
      </main>

      <footer className="grain relative isolate overflow-hidden bg-ink px-5 pt-24 text-white md:px-10">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <p className="max-w-3xl font-serif text-4xl leading-[1.1] font-medium text-balance md:text-6xl">Find the letters nobody wrote</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/import" className="inline-flex h-11 items-center rounded-md text-[15px] font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60">Add a claim file</Link>
            <Link href="/worklist" className={cn(button, "bg-white text-foreground focus-visible:ring-white/60")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
          </div>
        </div>
        <div className="mt-20 flex flex-col justify-between gap-x-12 gap-y-4 border-t border-white/20 pt-6 text-sm leading-relaxed text-white/75 md:flex-row">
          <p>Prototype. All claims are synthetic. Not legal advice.</p>
          <nav aria-label="Footer" className="flex shrink-0 gap-6">
            {[["/worklist", "Worklist"], ["/record", "Record"], ["/tests", "Test results"]].map(([to, label]) => <Link key={to} href={to} className="rounded-sm underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-white/60">{label}</Link>)}
          </nav>
        </div>
        <div className="mt-10 pb-4 md:mt-14"><Wordmark /></div>
      </footer>
    </>
  );
}

function Painting({ src }: { src: StaticImageData }) {
  return (
    <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[28rem] mask-b-from-55% sm:h-[36rem] lg:inset-y-0 lg:left-auto lg:h-full lg:w-[58%] lg:mask-b-from-100% lg:mask-l-from-60%">
      <Image src={src} alt="" sizes="(min-width: 1024px) 58vw, 100vw" className="size-full object-cover object-[50%_30%]" />
    </div>
  );
}

function Key({ mark, children }: { mark: string; children: React.ReactNode }) {
  return <li className="flex items-center gap-2.5"><span aria-hidden className={cn("h-5 w-1.5 rounded-full", mark)} />{children}</li>;
}

/** The name across the full width. The painting shows through the letters, and one letter is a gap. */
function Wordmark() {
  const letters = { x: 500, y: 226, textAnchor: "middle" as const, fontSize: 318, fontWeight: 500, letterSpacing: -7, className: "font-serif" };
  return (
    <svg viewBox="0 0 1000 240" aria-hidden className="block w-full">
      <mask id="wordmark"><text {...letters} fill="#fff">Lac<tspan fill="none">u</tspan>na</text></mask>
      <image href={fire.src} x="0" y="-150" width="1000" height="738" preserveAspectRatio="xMidYMid slice" mask="url(#wordmark)" />
      <text {...letters} fill="none">Lac<tspan stroke="#e2b9a6" strokeWidth="1.6" strokeDasharray="7 6">u</tspan>na</text>
    </svg>
  );
}
