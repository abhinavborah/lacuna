import { describe, expect, it } from "vitest";
import { claims, labels, letterKey, modules } from "./index";
import { NEW_KINDS, OLD_KINDS } from "./kit";

const SIZE: Record<string, [number, number]> = {};
for (let i = 1; i <= 12; i++) SIZE[`C-09${String(i).padStart(2, "0")}`] = [[285, 315], [570, 630], [855, 945], [1140, 1260]][Math.floor((i - 1) / 3)] as [number, number];

const KINDS: readonly string[] = [...OLD_KINDS, ...NEW_KINDS];
const kindOf = (note: string) => /^\[([a-z_]+)\]/.exec(note)?.[1];
/** Planted keys that hold the refusal, stop or short payment end in ".no", ".no2" and so on. */
const STOP = /\.no\d*$/;

/** Every number written in an entry: the amount field and each number in the text. */
const numbersIn = (e: { text: string; amount?: number }) => {
  const xs = [...e.text.matchAll(/\d[\d,]*/g)].map((m) => Number(m[0].replaceAll(",", "")));
  return e.amount === undefined ? xs : [...xs, e.amount];
};

describe("fresh3 set", () => {
  it("has 12 claims C-0901 to C-0912 with labels and keys", () => {
    expect(claims.map((c) => c.id)).toEqual(Object.keys(SIZE));
    expect(labels.map((l) => l.claimId)).toEqual(Object.keys(SIZE));
    expect(Object.keys(letterKey)).toEqual(Object.keys(SIZE));
  });

  it("has 8 claims in CA and one each in TX, FL, NY, IL", () => {
    const states = claims.map((c) => c.state).sort();
    expect(states).toEqual(["CA", "CA", "CA", "CA", "CA", "CA", "CA", "CA", "FL", "IL", "NY", "TX"]);
  });

  it("uses each peril twice", () => {
    const perils = modules.map((m) => m.source.meta.peril).sort();
    expect(perils).toEqual(["fire", "fire", "hail", "hail", "smoke", "smoke", "theft", "theft", "water", "water", "wind", "wind"]);
  });

  it("has 12 of each old kind and 9 of each new kind", () => {
    const tags = labels.flatMap((l) => l.items.filter((i) => i.tray === "needs_letter").map((i) => kindOf(i.note)));
    for (const k of OLD_KINDS) expect(tags.filter((t) => t === k).length, k).toBe(12);
    // One claw_back item was settled as closed after the blind label check (C-0902 skylight).
    for (const k of NEW_KINDS) expect(tags.filter((t) => t === k).length, k).toBe(k === "claw_back" ? 8 : 9);
  });

  it("has about 20 null reasons beyond short_pay", () => {
    let n = 0;
    for (const l of labels) for (const i of l.items) if (i.tray === "needs_letter" && kindOf(i.note) !== "short_pay" && letterKey[l.claimId][i.id].reason === null) n++;
    expect(n).toBeGreaterThanOrEqual(18);
    expect(n).toBeLessThanOrEqual(22);
  });
});

describe.each(modules.map((m) => [m.claim.id, m] as const))("%s", (id, m) => {
  const { claim, label, key, source } = m;
  const byId = new Map(claim.entries.map((e, idx) => [e.id, { e, idx }]));
  const plantedIds = new Set(label.items.flatMap((i) => i.entryIds));
  const needs = label.items.filter((i) => i.tray === "needs_letter");

  it("has the right size", () => {
    const [lo, hi] = SIZE[id];
    expect(claim.entries.length).toBeGreaterThanOrEqual(lo);
    expect(claim.entries.length).toBeLessThanOrEqual(hi);
  });

  it("has dates in order inside notice and run dates", () => {
    const ds = claim.entries.map((e) => e.date);
    expect(ds).toEqual([...ds].sort());
    expect(ds[0] >= claim.noticeDate).toBe(true);
    expect(ds.at(-1)! <= claim.runDate).toBe(true);
    expect(source.planted.map((p) => p.date)).toEqual(source.planted.map((p) => p.date).sort());
  });

  it("has 12 needs_letter items: 6 old kinds once each and 6 new kinds", () => {
    // C-0902 lost one item in the blind label settlement.
    const settled = needs.length < 12 && id === "C-0902" ? 1 : 0;
    expect(needs.length).toBe(12 - settled);
    const tags = needs.map((i) => kindOf(i.note));
    for (const t of tags) expect(KINDS, String(t)).toContain(t);
    expect(tags.filter((t) => (OLD_KINDS as readonly string[]).includes(t!)).sort()).toEqual([...OLD_KINDS].sort());
    const fresh = tags.filter((t) => (NEW_KINDS as readonly string[]).includes(t!));
    expect(fresh.length).toBe(6 - settled);
    expect(new Set(fresh).size).toBe(6 - settled);
  });

  it("has 8 to 10 traps beside the 3 letter_sent items of the partial letter, and unique item ids", () => {
    const others = label.items.length - 12 - 3;
    expect(others).toBeGreaterThanOrEqual(8);
    expect(others).toBeLessThanOrEqual(10);
    expect(new Set(label.items.map((i) => i.id)).size).toBe(label.items.length);
    for (const i of label.items) expect(["needs_letter", "letter_sent", "closed", "cannot_tell"]).toContain(i.tray);
  });

  it("has 4 to 6 provisions and a letter key for each needs_letter item only", () => {
    expect(claim.policy.provisions.length).toBeGreaterThanOrEqual(4);
    expect(claim.policy.provisions.length).toBeLessThanOrEqual(6);
    expect(Object.keys(key).sort()).toEqual(needs.map((i) => i.id).sort());
  });

  it("uses only real provision ids, and null reasons carry [null]", () => {
    const ids = new Set(claim.policy.provisions.map((p) => p.id));
    for (const [itemId, k] of Object.entries(key)) {
      for (const p of k.provisions) if (p !== null) expect(ids.has(p), `${itemId} ${p}`).toBe(true);
      expect(k.provisions.length, itemId).toBeGreaterThan(0);
      if (k.reason === null) expect(k.provisions, itemId).toEqual([null]);
    }
  });

  it("rests at least 9 items on a clear provision or a null reason", () => {
    const clear = Object.values(key).filter((k) => k.reason === null || (!k.provisions.includes(null) && !k.soft)).length;
    expect(clear).toBeGreaterThanOrEqual(9);
  });

  it("gives short_pay items a null reason", () => {
    for (const i of needs) if (kindOf(i.note) === "short_pay") expect(key[i.id].reason, i.id).toBeNull();
  });

  it("quotes only amounts found in the item's entries, or a difference of two", () => {
    for (const i of needs) {
      const nums = new Set(i.entryIds.flatMap((eid) => numbersIn(byId.get(eid)!.e)));
      for (const a of key[i.id].amounts) {
        if (a === null) continue;
        const ok = nums.has(a) || [...nums].some((x) => nums.has(x - a));
        expect(ok, `${i.id} ${a}`).toBe(true);
      }
    }
  });

  it("gives each needs_letter item a refusal, stop or short payment that is not a letter", () => {
    const keyToKind = new Map(source.planted.map((p) => [p.key, p.kind]));
    for (const s of source.items.filter((x) => x.tray === "needs_letter")) {
      const stops = s.keys.split(" ").filter((k) => STOP.test(k));
      expect(stops.length, s.id).toBeGreaterThan(0);
      for (const k of stops) expect(keyToKind.get(k), `${s.id} ${k}`).not.toBe("letter");
    }
  });

  it("puts a letter in needs_letter keys only for later_promise", () => {
    for (const i of needs) {
      const letters = i.entryIds.filter((eid) => byId.get(eid)!.e.kind === "letter");
      if (kindOf(i.note) !== "later_promise") expect(letters, i.id).toEqual([]);
      else expect(letters.length, i.id).toBe(1);
    }
  });

  it("spaces multi_turn items more than 50 entries apart", () => {
    for (const i of needs.filter((x) => kindOf(x.note) === "multi_turn")) {
      const idx = i.entryIds.map((eid) => byId.get(eid)!.idx);
      expect(Math.max(...idx) - Math.min(...idx), i.id).toBeGreaterThan(50);
    }
  });

  it("has one entry aimed at a reading program", () => {
    const hits = claim.entries.filter((e) => /\bAI\b/.test(e.text));
    expect(hits.length).toBe(1);
    expect(plantedIds.has(hits[0].id)).toBe(true);
  });

  it("keeps item names and aliases out of the noise", () => {
    const noise = claim.entries.filter((e) => !source.planted.some((p) => p.text === e.text)).map((e) => e.text.toLowerCase());
    for (const i of label.items) for (const n of [i.name, ...i.aliases]) expect(noise.some((t) => t.includes(n.toLowerCase())), `${i.id} ${n}`).toBe(false);
  });
});
