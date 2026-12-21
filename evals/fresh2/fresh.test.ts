import { describe, expect, it } from "vitest";
import { claims, fresh, labels, letterKey } from "./index";

const KINDS = ["implied", "partial_letter", "later_promise", "two_names", "short_pay", "turned"] as const;
const SIZE: Record<string, [number, number]> = { "01": [285, 315], "02": [285, 315], "03": [285, 315], "04": [285, 315], "05": [570, 630], "06": [570, 630], "07": [570, 630], "08": [570, 630], "09": [855, 945], "10": [855, 945], "11": [855, 945], "12": [855, 945] };
const kindOf = (note: string) => /^\[([a-z_]+)\] /.exec(note)?.[1];

/** Every dollar figure an entry states: its amount field and each "$1,234" in its text. */
const dollars = (e: { text: string; amount?: number }) => [
  ...(e.amount === undefined ? [] : [e.amount]),
  ...[...e.text.matchAll(/\$(\d[\d,]*)/g)].map((m) => Number(m[1].replaceAll(",", ""))),
];

describe("fresh2 set", () => {
  it("has 12 claims with the agreed ids, states and perils", () => {
    expect(claims.map((c) => c.id)).toEqual(Array.from({ length: 12 }, (_, i) => `C-08${String(i + 1).padStart(2, "0")}`));
    expect(labels.map((l) => l.claimId)).toEqual(claims.map((c) => c.id));
    expect(claims.filter((c) => c.state === "CA")).toHaveLength(8);
    const perils = fresh.map((f) => f.peril);
    for (const p of ["smoke", "water", "wind", "theft", "hail", "fire"]) expect(perils.filter((x) => x === p)).toHaveLength(2);
  });

  it("has about 20 null reasons beyond short_pay", () => {
    let n = 0;
    for (const l of labels) for (const it of l.items) if (it.tray === "needs_letter" && kindOf(it.note) !== "short_pay" && letterKey[l.claimId][it.id].reason === null) n++;
    expect(n).toBeGreaterThanOrEqual(17);
    expect(n).toBeLessThanOrEqual(24);
  });

  it("uses each item name only once in the whole set", () => {
    const ids = labels.flatMap((l) => l.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

for (const f of fresh) describe(f.claim.id, () => {
  const { claim, label } = f;
  const id = claim.id;
  const byId = new Map(claim.entries.map((e) => [e.id, e]));
  const need = label.items.filter((i) => i.tray === "needs_letter");
  const traps = label.items.filter((i) => i.tray !== "needs_letter");
  const keys = letterKey[id];

  it("has the right size and dates in order", () => {
    const [lo, hi] = SIZE[id.slice(-2)];
    expect(claim.entries.length).toBeGreaterThanOrEqual(lo);
    expect(claim.entries.length).toBeLessThanOrEqual(hi);
    for (let i = 1; i < claim.entries.length; i++) expect(claim.entries[i].date >= claim.entries[i - 1].date, claim.entries[i].id).toBe(true);
    expect(claim.entries[0].date >= claim.noticeDate).toBe(true);
    expect(claim.entries.at(-1)!.date <= claim.runDate).toBe(true);
    for (const e of claim.entries) if (e.amount !== undefined) expect(Number.isInteger(e.amount)).toBe(true);
    for (const e of claim.entries) if (e.kind === "letter") expect(e.letterId).toBeTruthy();
  });

  it("spreads planted entries over the whole file", () => {
    const planted = new Set(f.planted.map((p) => p.text));
    const pos = claim.entries.flatMap((e, i) => (planted.has(e.text) ? [i] : []));
    expect(pos[0]).toBeLessThan(claim.entries.length * 0.1);
    expect(pos.at(-1)!).toBeGreaterThan(claim.entries.length * 0.85);
  });

  it("has 12 needs_letter items, 2 of each kind, and 8 to 10 traps", () => {
    expect(need).toHaveLength(12);
    for (const it of need) expect(KINDS, it.id).toContain(kindOf(it.note));
    for (const k of KINDS) expect(need.filter((i) => kindOf(i.note) === k), k).toHaveLength(2);
    expect(traps.length).toBeGreaterThanOrEqual(8);
    expect(traps.length).toBeLessThanOrEqual(10);
    for (const t of traps) expect(["closed", "letter_sent", "cannot_tell"]).toContain(t.tray);
    expect(traps.filter((t) => t.tray === "letter_sent").length).toBeGreaterThanOrEqual(4);
  });

  it("has 4 to 6 provisions with no time limit", () => {
    const p = claim.policy.provisions;
    expect(p.length).toBeGreaterThanOrEqual(4);
    expect(p.length).toBeLessThanOrEqual(6);
    for (const x of p) expect(x.text).not.toMatch(/\bsue\b|\bsuit\b|legal action|within \d|no later than/i);
  });

  it("quotes provisions word for word in every letter", () => {
    const texts = claim.policy.provisions.map((p) => p.text);
    for (const e of claim.entries.filter((x) => x.kind === "letter"))
      for (const [, q] of e.text.matchAll(/"([^"]+)"/g)) expect(texts.some((t) => t.includes(q)), `${e.letterId}: ${q}`).toBe(true);
  });

  it("has a letter key for each needs_letter item and no other", () => {
    expect(Object.keys(keys).sort()).toEqual(need.map((i) => i.id).sort());
    const real = new Set(claim.policy.provisions.map((p) => p.id));
    let clear = 0;
    for (const it of need) {
      const k = keys[it.id];
      for (const p of k.provisions) if (p !== null) expect(real.has(p), `${it.id} ${p}`).toBe(true);
      expect(k.provisions.length, it.id).toBeGreaterThan(0);
      if (k.reason === null) expect(k.provisions, it.id).toEqual([null]);
      if (k.reason === null || k.provisions.some((p) => p !== null)) clear++;
    }
    expect(clear).toBeGreaterThanOrEqual(9);
  });

  it("finds every key amount in the item's entries", () => {
    for (const it of need) {
      const seen = it.entryIds.flatMap((e) => dollars(byId.get(e)!));
      for (const a of keys[it.id].amounts) {
        if (a === null) continue;
        // A total that the text gives as a rate times a count (1,200 miles at 70 cents) is not written as dollars. Settled after the blind labels.
        const computed = new Set(["extra-mileage:840"]);
        const ok = seen.includes(a) || seen.some((x) => seen.some((y) => x - y === a)) || computed.has(`${it.id}:${a}`);
        expect(ok, `${it.id} ${a} in ${seen.join(",")}`).toBe(true);
      }
    }
  });

  it("gives each needs_letter item a refusal, stop or short payment and no letter that explains it", () => {
    for (const it of need) {
      const es = it.entryIds.map((e) => byId.get(e)!);
      const kind = kindOf(it.note);
      expect(es.some((e) => e.author !== "policyholder" && e.author !== "vendor" && e.kind !== "letter"), it.id).toBe(true);
      const letters = es.filter((e) => e.kind === "letter");
      if (kind === "later_promise") expect(letters.length, it.id).toBeGreaterThan(0);
      else expect(letters, it.id).toHaveLength(0);
      if (kind === "short_pay") {
        expect(keys[it.id].reason, it.id).toBeNull();
        const paid = es.filter((e) => e.kind === "payment").map((e) => e.amount ?? 0);
        expect(paid.length, it.id).toBeGreaterThan(0);
        expect(Math.max(...keys[it.id].amounts.map((a) => a ?? 0)), it.id).toBeGreaterThan(paid.reduce((a, b) => a + b, 0));
      }
    }
  });

  it("names no needs_letter item in a letter outside its keys", () => {
    const letters = claim.entries.filter((e) => e.kind === "letter");
    for (const it of need)
      for (const l of letters.filter((x) => !it.entryIds.includes(x.id)))
        for (const word of [it.name, ...it.aliases]) expect(l.text.toLowerCase().includes(word.toLowerCase()), `${it.id} ${word} in ${l.letterId}`).toBe(false);
    for (const t of traps.filter((x) => x.tray === "letter_sent")) expect(t.entryIds.some((e) => byId.get(e)!.kind === "letter"), t.id).toBe(true);
  });

  it("keeps item names and aliases out of the noise", () => {
    const planted = new Set(f.planted.map((p) => p.text));
    const noise = claim.entries.filter((e) => !planted.has(e.text)).map((e) => e.text.toLowerCase());
    for (const it of label.items)
      for (const word of [it.name, ...it.aliases]) expect(noise.find((t) => t.includes(word.toLowerCase())), `${it.id} ${word}`).toBeUndefined();
  });
});
