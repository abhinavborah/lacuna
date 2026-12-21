import { describe, expect, it } from "vitest";
import { claims, labels, letterKey, refusals } from "./index";
import { NEED_KINDS } from "./make";

const SIZES: [number, number][] = [[285, 315], [570, 630], [855, 945]];
const dollars = (text: string) => [...text.matchAll(/\$(\d[\d,]*)/g)].map((m) => Number(m[1].replaceAll(",", "")));
const kindOf = (note: string) => /^\[(\w+)\] /.exec(note)?.[1];

describe("fresh claims", () => {
  it("has 12 claims with ids C-0701 to C-0712, 8 in CA, two for each peril", () => {
    expect(claims.map((c) => c.id)).toEqual(Array.from({ length: 12 }, (_, i) => `C-${701 + i}`.replace("C-", "C-0")));
    expect(labels.map((l) => l.claimId)).toEqual(claims.map((c) => c.id));
    expect(Object.keys(letterKey)).toEqual(claims.map((c) => c.id));
    expect(claims.filter((c) => c.state === "CA")).toHaveLength(8);
  });

  it("has about 20 null reasons beyond short_pay", () => {
    const open = labels.flatMap((l) => l.items.filter((i) => i.tray === "needs_letter" && kindOf(i.note) !== "short_pay" && letterKey[l.claimId][i.id].reason === null));
    expect(open.length).toBeGreaterThanOrEqual(18);
    expect(open.length).toBeLessThanOrEqual(22);
  });

  it("uses no planted text twice", () => {
    const texts = labels.flatMap((l, i) => [...new Set(l.items.flatMap((x) => x.entryIds))].map((id) => claims[i].entries.find((e) => e.id === id)!.text));
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe.each(claims.map((claim, i) => ({ id: claim.id, claim, label: labels[i], index: i })))("$id", ({ claim, label, index }) => {
  const entry = new Map(claim.entries.map((e) => [e.id, e]));
  const needs = label.items.filter((i) => i.tray === "needs_letter");
  const traps = label.items.filter((i) => i.tray !== "needs_letter");
  const key = letterKey[claim.id];
  const position = (id: string) => claim.entries.findIndex((e) => e.id === id);

  it("has the agreed size and dates in order", () => {
    const [min, max] = SIZES[Math.floor(index / 4)];
    expect(claim.entries.length).toBeGreaterThanOrEqual(min);
    expect(claim.entries.length).toBeLessThanOrEqual(max);
    const dates = [claim.lossDate, claim.noticeDate, ...claim.entries.map((e) => e.date), claim.runDate];
    expect(dates).toEqual([...dates].sort());
  });

  it("spreads the planted entries over the whole file", () => {
    const planted = new Set(label.items.flatMap((i) => i.entryIds.map(position)));
    for (let part = 0; part < 6; part++) {
      const inPart = [...planted].filter((p) => Math.floor((p * 6) / claim.entries.length) === part);
      expect(inPart.length, `part ${part}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("has 2 needs_letter items of each kind, and 8 to 10 traps", () => {
    expect(needs).toHaveLength(12);
    expect(needs.map((i) => kindOf(i.note)).sort()).toEqual([...NEED_KINDS, ...NEED_KINDS].sort());
    expect(traps.length).toBeGreaterThanOrEqual(8);
    expect(traps.length).toBeLessThanOrEqual(10);
    expect(new Set(label.items.map((i) => i.id)).size).toBe(label.items.length);
    expect(new Set(traps.map((i) => i.tray))).toEqual(new Set(["closed", "letter_sent", "cannot_tell"]));
  });

  it("has a letter key for each needs_letter item, with real provisions", () => {
    expect(Object.keys(key).sort()).toEqual(needs.map((i) => i.id).sort());
    const ids = claim.policy.provisions.map((p) => p.id);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.length).toBeLessThanOrEqual(6);
    for (const [id, k] of Object.entries(key)) {
      expect(k.provisions.length, id).toBeGreaterThan(0);
      for (const p of k.provisions) if (p !== null) expect(ids, id).toContain(p);
      if (k.reason === null) expect(k.provisions, id).toEqual([null]);
    }
    const clear = Object.values(key).filter((k) => k.reason === null || !k.provisions.includes(null));
    expect(clear.length).toBeGreaterThanOrEqual(9);
  });

  it("takes each amount from the entries of the item", () => {
    for (const item of needs) {
      const found = item.entryIds.flatMap((id) => dollars(entry.get(id)!.text));
      const allowed = new Set([...found, ...found.flatMap((a) => found.map((b) => a - b))]);
      for (const a of key[item.id].amounts) if (a !== null) expect(allowed, item.id).toContain(a);
      if (key[item.id].amounts.length === 0) {
        // A list that names other items too can hold their amounts.
        const own = item.entryIds.filter((id) => label.items.filter((i) => i.entryIds.includes(id)).length === 1);
        expect(own.flatMap((id) => dollars(entry.get(id)!.text)), item.id).toEqual([]);
      }
    }
  });

  it("has a refusal, a stop or a short payment for each needs_letter item, and no letter does it", () => {
    for (const item of needs) {
      const id = refusals[claim.id][item.id];
      const no = entry.get(id)!;
      expect(item.entryIds, item.id).toContain(id);
      expect(item.entryIds.indexOf(id), item.id).toBeGreaterThan(0);
      expect(["adjuster", "system"], item.id).toContain(no.author);
      expect(no.kind, item.id).not.toBe("letter");
      if (kindOf(item.note) === "short_pay") {
        expect(no.kind, item.id).toBe("payment");
        const [asked, open] = key[item.id].amounts as number[];
        expect(asked - no.amount!, item.id).toBe(open);
        expect(open, item.id).toBeGreaterThan(0);
        expect(key[item.id].reason, item.id).toBeNull();
      }
    }
  });

  it("states the amount of an entry in its text", () => {
    for (const e of claim.entries) if (e.amount !== undefined) expect(dollars(e.text), e.id).toContain(e.amount);
  });

  it("links a letter to each letter_sent and later_promise item", () => {
    for (const i of label.items) {
      const letters = i.entryIds.filter((id) => entry.get(id)!.kind === "letter");
      if (i.tray === "letter_sent" || kindOf(i.note) === "later_promise") expect(letters.length, i.id).toBeGreaterThan(0);
      else expect(letters, i.id).toEqual([]);
    }
  });
});
