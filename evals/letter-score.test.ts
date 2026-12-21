import { describe, expect, it } from "vitest";
import { seedClaims } from "@/data";
import { labels } from "@/data/labels";
import { letterKey } from "./letter-key";
import { matchLetters, scoreItem } from "./letter-score";
import type { LetterItem, LetterRun } from "./letters";

const claim = seedClaims.find((c) => c.id === "C-0502")!;
const label = labels.find((l) => l.claimId === "C-0502")!;
const tile = label.items.find((i) => i.id === "bath-tile")!;
const storage = label.items.find((i) => i.id === "storage")!;
const key = letterKey["C-0502"];
const good: LetterItem = { name: "Hall bath tile", entryIds: ["E61", "E89"], quote: "We are not paying for the tile.", quoteEntryId: "E89", amount: null, reason: "The crack is old, there is a patch of grout over it.", provisionId: "wear", provisionQuote: "damage that was there before the loss", application: "The old crack was there before the loss." };
const run: LetterRun = { claimId: "C-0502", method: "plain", run: 1, items: [good], reviewNotice: "Los Angeles, CA 90013, telephone 1-800-927-4357", timeLimit: "The last day is [date].", inputTokens: 0, outputTokens: 0, durationMs: 0 };
const yes = { reason: true, explains: true };

describe("letter score", () => {
  it("has a key for each held-out item that needs a letter", () => {
    for (const l of labels.filter((x) => x.split === "heldout")) expect(Object.keys(letterKey[l.claimId] ?? {}).sort()).toEqual(l.items.filter((i) => i.tray === "needs_letter").map((i) => i.id).sort());
  });
  it("passes a good letter", () => {
    expect(matchLetters(run, label.items).get("bath-tile")).toBe(0);
    expect(scoreItem(tile, key["bath-tile"], good, run, claim, yes)).toMatchObject({ ready: true, invented: false });
  });
  it("fails a changed quote, a wrong provision, a guessed date and a judge no", () => {
    const f = (p: Partial<LetterItem>, r: Partial<LetterRun> = {}, v = yes) => scoreItem(tile, key["bath-tile"], { ...good, ...p }, { ...run, ...r }, claim, v).checks;
    expect(f({ provisionQuote: "damage from before the loss" }).quote).toBe(false);
    expect(f({ provisionId: "match" }).provision).toBe(false);
    expect(f({}, { timeLimit: "The last day is 14 Aug 2027." }).limit).toBe(false);
    expect(f({}, {}, { reason: true, explains: false }).explains).toBe(false);
  });
  it("wants an open reason when the file gives none", () => {
    const blank: LetterItem = { ...good, name: "Storage unit", entryIds: ["E50", "E86"], quote: "Supervisor says no on the storage unit.", quoteEntryId: "E86", amount: 140, reason: "", provisionId: null, provisionQuote: "", application: "" };
    expect(scoreItem(storage, key.storage, blank, run, claim, undefined).ready).toBe(true);
    expect(scoreItem(storage, key.storage, { ...blank, reason: "Not part of living expense." }, run, claim, yes)).toMatchObject({ ready: false, invented: true });
  });
});
