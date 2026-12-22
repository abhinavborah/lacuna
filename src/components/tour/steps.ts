/** `on` is a CSS selector. A step with no `on` is a centred card. */
export type TourStep = { on?: string; title: string; body: string };

const main = "#main h1";

const TOURS: Record<string, TourStep[]> = {
  worklist: [
    { on: main, title: "The worklist", body: "This page lists each refusal that has no letter. Lacuna found them in the claim files." },
    { on: "[data-tour=rows]", title: "Refusals with no letter", body: "Each row is one refusal. The quote comes from the claim file." },
    { on: "[data-tour=trays]", title: "When the file is not clear", body: "The Cannot tell tray holds the items that the file does not settle. A person checks those." },
    { on: "[data-tour=add]", title: "Try another file", body: "Add your own claim file here." },
  ],
  claim: [
    { on: main, title: "One claim", body: "This page shows what Lacuna found in one claim file." },
    { on: "[data-tour=items]", title: "The items", body: "Each item is one request that was refused. Pick one to see its trail." },
    { on: "[data-tour=trail]", title: "What happened, word for word", body: "It shows the request, the refusal, and then the letter or the gap where a letter should be. Click a line to see it in the claim file." },
    { on: "[data-tour=decide]", title: "You decide", body: "Write the letter, pay after all, or send it to counsel. This prototype sends nothing." },
    { on: "[data-tour=file]", title: "The claim file", body: "Open the full file to check any quote against its source." },
  ],
  tests: [
    { title: "Test results", body: "This page compares Lacuna with one plain prompt on synthetic claims. The newest test is first." },
    { on: "[data-tour=tests-result]", title: "One result", body: "What each method found and missed on the same claims." },
  ],
  record: [
    { on: main, title: "The record", body: "This page lists every decision, with the time and the note." },
    { on: "[data-tour=decisions]", title: "Decisions", body: "Each row is one decision. The record does not show that a letter was enough or on time." },
    { on: "[data-tour=csv]", title: "Download", body: "Download the record as a CSV file." },
  ],
  import: [
    { title: "Add a claim", body: "Paste a claim file or choose a .txt file. After you add it, open the claim and press Read this claim. A refusal with no letter then goes on the worklist." },
  ],
};

const FALLBACK: TourStep[] = [
  { title: "Lacuna", body: "Lacuna finds refusals that have no letter in a claim file. Use the menu to open the worklist." },
];

/** The tour for a path. Unknown paths get one centred step. */
export function toursFor(path: string): TourStep[] {
  if (path === "/worklist") return TOURS.worklist;
  if (path.startsWith("/claims/")) return TOURS.claim;
  const key = path.replace(/^\//, "");
  return TOURS[key] ?? FALLBACK;
}

/** Keep the steps that can be shown. A step with a selector whose element is missing is dropped, never shown empty. */
export function pick(steps: TourStep[], exists: (selector: string) => boolean): TourStep[] {
  const kept = steps.filter((s) => !s.on || exists(s.on));
  return kept.length ? kept : [{ title: steps[0].title, body: steps[0].body }];
}
