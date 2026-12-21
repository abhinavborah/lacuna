import type { Item, RunResult } from "@/contract";

const base = { letterLinks: [], amountAsked: null, amountPaid: null, amountOpen: null, days: null, flags: [], repeatCount: 1, reason: null } satisfies Partial<Item>;

/** Written by hand from the worked case, so that screens have data before the first model run. */
export const exampleRun: RunResult = {
  id: "example-C-0412",
  claimId: "C-0412",
  mode: "example",
  model: "none",
  startedAt: "2026-12-21T00:00:00.000Z",
  finishedAt: "2026-12-21T00:00:00.000Z",
  errors: [],
  stats: { entries: 13, windows: 1, modelCalls: 0, droppedQuotes: 0, inputTokens: null, outputTokens: null, costUsd: null, durationMs: 0 },
  items: [
    { ...base, id: "housing-payments", name: "Housing payments", tray: "needs_letter", whatHappened: "Stopped, 8 Mar", days: 7, flags: ["ask_counsel"], reason: { text: "Vendor says home cleared.", entryId: "E140" }, events: [
      { kind: "payment", entryId: "E4", date: "2027-01-15", quote: "Hotel 12 to 19 Jan paid under ALE." },
      { kind: "stop", entryId: "E140", date: "2027-03-08", quote: "ALE closed. Vendor says home cleared. No further hotel." } ] },
    { ...base, id: "meals", name: "Meals", tray: "needs_letter", whatHappened: "Refused by phone, 19 Jan", days: 55, flags: ["may_be_late", "ask_counsel"], repeatCount: 2, reason: { text: "Meals with family are normal cost, not on ALE.", entryId: "E12" }, events: [
      { kind: "request", entryId: "E12", date: "2027-01-19", quote: "PH asked about meals at sister's house." },
      { kind: "refusal", entryId: "E12", date: "2027-01-19", quote: "Told PH meals with family are normal cost, not on ALE." },
      { kind: "request", entryId: "E70", date: "2027-02-22", quote: "PH asked again about the meals." } ] },
    { ...base, id: "hygienist", name: "Hygienist", tray: "needs_letter", whatHappened: "Refused in a note, 28 Jan", days: 46, flags: ["may_be_late", "ask_counsel"], reason: { text: "We use our vendor, not something we do when home is standing.", entryId: "E31" }, events: [
      { kind: "request", entryId: "E31", date: "2027-01-28", quote: "PH asks for hygienist." },
      { kind: "refusal", entryId: "E31", date: "2027-01-28", quote: "Told PH we use our vendor, not something we do when home is standing." } ] },
    { ...base, id: "cleaning", name: "Cleaning", tray: "needs_letter", whatHappened: "Paid $1,700 of $2,300", amountAsked: 2300, amountPaid: 1700, amountOpen: 600, days: 13, events: [
      { kind: "request", entryId: "E93", date: "2027-03-02", quote: "Cleaning invoice, whole home, $2,300." },
      { kind: "part_payment", entryId: "E101", date: "2027-03-02", quote: "Cleaning paid $1,700." } ] },
    { ...base, id: "mattresses", name: "Mattresses", tray: "letter_sent", whatHappened: "Refused in letter L1, 20 Feb", amountAsked: 2380, amountOpen: 2380, days: 32, reason: { text: "Our vendor cleaned them and found no remaining damage.", entryId: "E64" }, events: [
      { kind: "request", entryId: "E55", date: "2027-02-11", quote: "Please replace the 2 mattresses." } ], letterLinks: [
      { letterId: "L1", entryId: "E64", quote: "We are unable to pay for replacement of two mattresses, $2,380.", namesReason: true } ] },
    { ...base, id: "air-purifier", name: "Air purifier rental", tray: "cannot_tell", whatHappened: "No answer after 24 Feb", days: 19, events: [
      { kind: "request", entryId: "E77", date: "2027-02-24", quote: "PH asks about air purifier rental." },
      { kind: "pending", entryId: "E77", date: "2027-02-24", quote: "Asked PH to keep receipts, will look." } ] },
    { ...base, id: "extinguisher", name: "Extinguisher refill", tray: "closed", whatHappened: "Paid in full, 26 Feb", amountAsked: 35, amountPaid: 35, amountOpen: 0, events: [
      { kind: "request", entryId: "E90", date: "2027-02-25", quote: "PH asks about extinguisher refill $35." },
      { kind: "payment", entryId: "E91", date: "2027-02-26", quote: "Extinguisher refill paid." } ] },
  ],
};
