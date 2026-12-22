import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import seal from "@/assets/seal.webp";
import fire from "@/assets/turner-fire.webp";
import writer from "@/assets/terborch-writer.webp";
import { exampleClaim } from "@/data/example";
import { seedClaims } from "@/data";
import { savedRuns } from "@/runs";
import summary from "@/features/tests/summary.json";
import { ClaimStory, type Step } from "@/features/landing/claim-story";
import { HeroDemo } from "@/features/landing/hero-demo";
import { ThemeIcon, ThemeSwitch } from "@/components/theme-switch";
import { applyDecisions, renderLetter } from "@/contract";
import { exampleDecisions } from "@/db/examples";
import { draftFromRules } from "@/engine/draft";
import { cn } from "@/lib/utils";
import { landingFacts } from "@/features/landing/facts";
import { letterTests, sum } from "./(app)/tests/letter-tests";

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

// Counts: findings 3, 7 and 14 of the exam report. The report calls them alleged violations.
const FAULTS = [
  ["24", "No written refusal with the reasons", "Lacuna finds each no that has no letter, and shows its words and its entry."],
  ["29", "No notice, or a wrong one, of the time limit to sue", "Lacuna asks for the last day. The letter stays locked until a person fills it in."],
  ["11", "No word about the right to a state review", "Lacuna puts the state's address and phone number in the letter, or keeps the letter locked."],
];

const WHO = [
  ["The model", "reads the file and copies the exact words. A refusal with no quote does not become a row."],
  ["Code", "matches each no to a letter, counts the days and picks the list."],
  ["The supervisor", "makes every decision. Nothing is approved without a person."],
];

const button = "group/go inline-flex h-11 w-fit items-center gap-2 rounded-lg px-5 text-base font-medium outline-none transition-transform duration-200 ease-out active:scale-[0.98] focus-visible:ring-3";
const arrow = "size-4 transition-transform duration-200 ease-out group-hover/go:translate-x-1";

export default function Landing() {
  const runs = savedRuns;
  const meals = runs.find((r) => r.claimId === "C-0412")!.items.find((i) => i.id === "meals")!;
  const hero = seedClaims.find((c) => c.id === HERO)!;
  // The same state the app starts from, so the demo agrees with the figures above it.
  const heroItems = applyDecisions(runs.find((r) => r.claimId === HERO)!.items, exampleDecisions.filter((d) => d.claimId === HERO));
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
  const f = landingFacts(runs, seedClaims.length, summary.claims.length);
  const test = letterTests().find((t) => t.id === "letters-fresh")!;
  const test2 = letterTests().find((t) => t.id === "letters-fresh2");
  const test3 = letterTests().find((t) => t.id === "letters-fresh3");
  const testClaims = Object.keys(test.data.paired.readyByClaim.lacuna).length;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <div className="bg-linear-to-b from-muted from-75% to-background px-5 pb-20 md:px-10 md:pb-28">
        <header className="page-w flex items-center justify-between gap-4 py-5">
          <Link href="/" className="group/logo flex items-center gap-2.5 rounded-md font-serif text-2xl font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
            <Image src={seal} alt="" unoptimized className="size-10 transition-transform duration-300 ease-out group-hover/logo:-rotate-12" />
            Lacuna
          </Link>
          <nav aria-label="Main" className="flex items-center gap-6 text-base font-medium">
            <a href="#claim" className="hidden min-h-6 rounded-sm py-1 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60 sm:block">How it works</a>
            <a href="#rule" className="hidden min-h-6 rounded-sm py-1 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60 sm:block">Why it matters</a>
            <ThemeSwitch side="bottom" align="end" trigger={<button type="button" aria-label="Theme" className="inline-flex size-10 items-center justify-center rounded-md outline-none hover:bg-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/60"><ThemeIcon className="size-5" strokeWidth={1.6} /></button>} />
            <Link href="/worklist" className={cn(button, "h-10 bg-primary px-4 text-primary-foreground")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
          </nav>
        </header>
        <div id="main" className="page-w">
          <div className="rise flex flex-col items-center pt-4 pb-6 text-center md:pt-6 md:pb-6">
            <h1 className="max-w-4xl font-serif text-[2.75rem] leading-[1.05] font-medium tracking-[-0.02em] text-balance md:text-6xl xl:text-7xl">Find the <PenMark>missing</PenMark> denial letters in insurance claims</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-balance text-foreground/75 md:text-xl md:leading-relaxed">Lacuna reads the claim file, shows refusals to pay that <strong className="font-medium text-foreground">nobody put in writing</strong>, and drafts the letters for you to approve.</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link href="/worklist" className={cn(button, "bg-primary text-primary-foreground")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
              <Link href={`/claims/${hero.id}?item=${HERO_ITEM}`} className="inline-flex h-11 items-center rounded-md text-base font-medium underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-3 focus-visible:ring-ring/60">See an example claim</Link>
            </div>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm text-muted-foreground tabular-nums">
              <li><strong className="font-medium text-foreground">{f.refusals}</strong> refusals with no letter</li>
              <li><strong className="font-medium text-foreground">{f.read} of {f.claims}</strong> synthetic claims read</li>
              <li>longest wait <strong className="font-medium text-foreground">{f.longest} days</strong></li>
            </ul>
          </div>
          <div className="grain relative isolate overflow-hidden rounded-2xl p-3 md:p-6">
            <Image src={fire} alt="" priority sizes="(min-width: 1280px) 84rem, 100vw" className="drift absolute inset-0 -z-10 size-full object-cover object-[55%_35%]" />
            <HeroDemo entryCount={hero.entries.length} claim={heroClaim} items={heroItems} itemId={HERO_ITEM} letter={renderLetter(draft, hero)} form={{ reason: draft.sections[0].reason, source: draft.sections[0].reasonSource ?? "", provision: `${wear.section}, ${wear.title}`, quote: wear.text, application: draft.sections[0].application, timeLimit: draft.timeLimit }} />
          </div>
        </div>
      </div>

      <main>
        <section className="relative isolate overflow-x-clip px-5 py-20 md:px-10 md:pt-24 md:pb-12">
          <div aria-hidden className="page-wash absolute inset-x-0 top-0 -z-10 h-80" />
          <div className="page-w">
            <div className="ruled font-serif text-4xl font-medium md:text-6xl">
            <p className="text-pretty">
              An adjuster says no on the phone, types a note, and the <span className="sr-only">letter</span>
              <span aria-hidden className="gap-in mx-1 inline-block h-[0.95em] w-[2.7em] translate-y-[0.03em] rounded-md border-2 border-dashed border-stamp" /> never goes out.
            </p>
            </div>
            <div className="mt-14 grid gap-8 text-lg leading-relaxed text-muted-foreground md:grid-cols-2 md:gap-16">
              <p className="text-pretty">A <em className="font-serif text-lg text-foreground">lacuna</em> is a gap in a manuscript where words are missing. A letter check cannot find one, because it starts from the letters that somebody wrote.</p>
              <p className="text-pretty">California requires each denial in writing, with the reasons and the policy words behind them. A no on the phone leaves the family with nothing to check.</p>
            </div>
          </div>
        </section>

        <section id="claim" aria-label="One claim, from the call to the decision" className="overflow-x-clip frame px-5 py-12 md:px-10 lg:pt-12 lg:pb-24">
          <div className="page-w"><ClaimStory entries={entries} steps={STEPS} gap={{ item: meals.name, happened: meals.whatHappened, days: meals.days! }} /></div>
        </section>

        <section className="grain relative isolate overflow-hidden bg-ink text-white">
          <Painting src={writer} />
          <div className="relative px-5 pt-[26rem] pb-20 sm:pt-[34rem] md:px-10 lg:flex lg:min-h-[46rem] lg:flex-col lg:justify-center lg:py-28">
            <div className="page-w w-full"><div className="lg:w-1/2">
            <h2 className="max-w-xl font-serif text-4xl leading-[1.08] font-medium text-balance md:text-5xl xl:text-6xl"><span className="block">The model reads.</span> <span className="block">A person answers.</span></h2>
            <dl className="mt-10 max-w-lg divide-y divide-white/20 border-y border-white/20">
              {WHO.map(([who, what]) => (
                <div key={who} className="grid gap-1 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="font-semibold">{who}</dt>
                  <dd className="leading-relaxed text-white/85">{what}</dd>
                </div>
              ))}
            </dl>
            </div></div>
          </div>
        </section>

        <section id="rule" className="px-5 py-20 md:px-10 md:py-28">
          <div className="page-w">
            <div className="flex flex-col gap-6">
              <h2 className="font-serif text-4xl leading-[1.1] font-medium text-balance md:text-6xl">A missing letter is a fault that examiners count</h2>
              <div className="flex max-w-3xl flex-col gap-5 sm:flex-row sm:items-center">
                <p className="text-lg leading-relaxed text-pretty text-muted-foreground">California read 220 claim files of one home insurer. The report, adopted in May 2026, alleges these faults.</p>
                <a href={EXAM} className="group/doc flex shrink-0 items-start gap-3 rounded-lg border bg-card px-4 py-3 shadow-sm outline-none transition-shadow duration-200 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-64">
                  <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                  <span className="text-sm leading-snug"><span className="block font-medium text-foreground">Market conduct report on State Farm General</span><span className="block text-muted-foreground">Adopted May 2026</span><span className="mt-1 inline-block text-link underline underline-offset-4">Read the report (PDF)</span></span>
                </a>
              </div>
            </div>
            <dl className="mt-14 border-t">
              {FAULTS.map(([count, fault, answer]) => (
                <div key={fault} className="grid items-baseline gap-x-10 gap-y-2 border-b py-7 md:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] md:py-9">
                  <dt className="contents">
                    <span className="font-serif text-6xl leading-none font-medium text-amber-ink tabular-nums md:text-7xl">{count}<span className="sr-only"> times: </span></span>
                    <span className="font-serif text-2xl leading-snug font-medium text-balance md:text-3xl">{fault}</span>
                  </dt>
                  <dd className="text-lg leading-relaxed text-pretty text-muted-foreground">{answer}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-10 max-w-3xl text-lg leading-relaxed text-pretty">In a test on {testClaims} new synthetic claims, one plain prompt gave more letters ready to approve than our multi-step reader: {sum(test.data.plain.ready)} against {sum(test.data.lacuna.ready)} of {test.data.lacuna.itemRuns}.{test2 && <> We found the cause, fixed it and ran a second test on 12 more claims: Lacuna {sum(test2.data.lacuna.ready)}, the plain prompt {sum(test2.data.plain.ready)}, a gap that could be chance.</>}{test3 && <> On a third set of 12 harder claims, the plain prompt led again: {sum(test3.data.plain.ready)} against {sum(test3.data.lacuna.ready)}. So the plan reads with one plain prompt.</>} Reading is the easy part. Lacuna also checks every refusal against every letter, asks a person to approve, and keeps the record.{" "}<Link href="/tests" className="rounded-sm text-link underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">See the test and the plain prompt next to it</Link></p>
          </div>
        </section>
      </main>

      <footer className="grain relative isolate overflow-hidden bg-ink px-5 pt-24 text-white md:px-10">
        <div className="page-w">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <p className="max-w-3xl font-serif text-4xl leading-[1.1] font-medium text-balance md:text-6xl">Find the letters nobody wrote</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/import" className="inline-flex h-11 items-center rounded-md text-base font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white/60">Add a claim file</Link>
            <Link href="/worklist" className={cn(button, "bg-white text-ink focus-visible:ring-white/60")}>Go to the app <ArrowRight aria-hidden className={arrow} /></Link>
          </div>
        </div>
        <p className="mt-20 text-sm text-white/75 tabular-nums">Synthetic claims.</p>
        <div className="mt-4 flex flex-col justify-between gap-x-12 gap-y-4 border-t border-white/20 pt-6 text-sm leading-relaxed text-white/75 md:flex-row">
          <p>Prototype. All claims are synthetic. Not legal advice.</p>
          <nav aria-label="Footer" className="flex shrink-0 gap-6">
            {[["/worklist", "Worklist"], ["/record", "Record"], ["/tests", "Test results"]].map(([to, label]) => <Link key={to} href={to} className="rounded-sm underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-white/60">{label}</Link>)}
          </nav>
        </div>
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

/** The brick colour means "no letter" in the app. The stroke is drawn once, like a reviewer's pen. */
function PenMark({ children }: { children: string }) {
  return (
    <em className="relative inline-block text-amber-ink">
      {children}
      <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute inset-x-0 top-[90%] h-[0.16em] w-full overflow-visible">
        <path d="M2 4 C 50 8, 120 11, 198 7" pathLength={1} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" className="pen" />
      </svg>
    </em>
  );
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
