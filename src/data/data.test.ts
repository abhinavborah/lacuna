import { describe, expect, it } from "vitest";
import { ClaimFileSchema } from "@/contract";
import { seedClaims } from "./index";
import { labels } from "./labels";

const heldout = labels.filter((l) => l.split === "heldout");
const heldoutItems = heldout.flatMap((l) => l.items);
const claimOf = (id: string) => seedClaims.find((c) => c.id === id)!;

describe("claim files", () => {
  it("has 12 claims with unique ids and a label each", () => {
    expect(seedClaims).toHaveLength(12);
    expect(new Set(seedClaims.map((c) => c.id)).size).toBe(12);
    expect(labels.map((l) => l.claimId).sort()).toEqual(seedClaims.map((c) => c.id).sort());
  });

  it.each(seedClaims.map((c) => [c.id, c] as const))("%s fits the schema and its dates run forward", (_id, c) => {
    expect(ClaimFileSchema.safeParse(c).success).toBe(true);
    expect(c.lossDate <= c.noticeDate).toBe(true);
    let prev = c.noticeDate;
    for (const e of c.entries) {
      expect(e.date >= prev, `${c.id} ${e.id} goes back in time`).toBe(true);
      expect(e.date <= c.runDate, `${c.id} ${e.id} is after the run date`).toBe(true);
      prev = e.date;
    }
    expect(c.entries[0].date >= c.noticeDate).toBe(true);
  });

  it.each(seedClaims.map((c) => [c.id, c] as const))("%s: letters have a letterId, text is clean and unique", (_id, c) => {
    for (const e of c.entries) {
      expect(e.kind === "letter", `${c.id} ${e.id}`).toBe(Boolean(e.letterId));
      expect(e.text).not.toMatch(/—|--/u);
    }
    expect(new Set(c.entries.map((e) => e.text)).size).toBe(c.entries.length);
    const ids = c.entries.filter((e) => e.letterId).map((e) => e.letterId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(seedClaims.map((c) => [c.id, c] as const))("%s: a letter quotes its policy word for word", (_id, c) => {
    for (const e of c.entries.filter((x) => x.letterId)) {
      const m = /Section [A-Za-z]+, [^.]*? says (.+?)\.(?: |$)/.exec(e.text);
      if (!m) continue; // a status letter decides nothing and quotes nothing
      expect(c.policy.provisions.some((p) => p.text.toLowerCase().includes(m[1].toLowerCase())), `${c.id} ${e.letterId}: "${m[1]}"`).toBe(true);
    }
  });

  it("gives every claim its own policy of 3 to 5 provisions", () => {
    const forms = new Set<string>();
    for (const c of seedClaims.filter((x) => x.id !== "C-0412")) {
      expect(c.policy.provisions.length).toBeGreaterThanOrEqual(3);
      expect(c.policy.provisions.length).toBeLessThanOrEqual(5);
      forms.add(c.policy.form);
    }
    expect(forms.size).toBe(11);
  });

  it("mixes status, state and year", () => {
    expect(new Set(seedClaims.map((c) => c.status))).toEqual(new Set(["open", "paid", "closed"]));
    expect(seedClaims.filter((c) => c.state === "CA").length).toBeGreaterThan(6);
    expect(new Set(seedClaims.map((c) => c.state))).toEqual(new Set(["CA", "IL", "DE"]));
    expect(new Set(seedClaims.map((c) => c.lossDate.slice(0, 4)))).toEqual(new Set(["2026", "2027"]));
  });

  it("has the size mix", () => {
    const big = heldout.filter((l) => claimOf(l.claimId).entries.length >= 100);
    expect(big.length).toBeGreaterThanOrEqual(4);
    for (const l of big) expect(claimOf(l.claimId).entries.length).toBeLessThanOrEqual(180);
    for (const c of seedClaims.filter((x) => x.id !== "C-0412" && !big.some((l) => l.claimId === x.id))) {
      expect(c.entries.length, c.id).toBeGreaterThanOrEqual(20);
      expect(c.entries.length, c.id).toBeLessThanOrEqual(60);
    }
  });
});

describe("answer key", () => {
  it("splits 4 dev and 8 held-out, with C-0412 in dev", () => {
    expect(labels.filter((l) => l.split === "dev")).toHaveLength(4);
    expect(heldout).toHaveLength(8);
    expect(labels.find((l) => l.claimId === "C-0412")?.split).toBe("dev");
  });

  it("points every label at entries that exist", () => {
    for (const l of labels) {
      const ids = new Set(claimOf(l.claimId).entries.map((e) => e.id));
      expect(new Set(l.items.map((i) => i.id)).size, l.claimId).toBe(l.items.length);
      for (const i of l.items) {
        expect(i.entryIds.length, `${l.claimId} ${i.id}`).toBeGreaterThan(0);
        for (const id of i.entryIds) expect(ids.has(id), `${l.claimId} ${i.id} ${id}`).toBe(true);
      }
    }
  });

  it("proves a letter_sent item with a letter entry", () => {
    for (const l of labels)
      for (const i of l.items.filter((x) => x.tray === "letter_sent"))
        expect(i.entryIds.some((id) => claimOf(l.claimId).entries.find((e) => e.id === id)?.kind === "letter"), `${l.claimId} ${i.id}`).toBe(true);
  });

  it("holds the held-out counts", () => {
    const n = (t: string) => heldoutItems.filter((i) => i.tray === t).length;
    expect(n("needs_letter")).toBeGreaterThanOrEqual(40);
    expect(n("closed") + n("letter_sent")).toBeGreaterThanOrEqual(40);
    expect(n("cannot_tell")).toBeGreaterThanOrEqual(12);
  });

  it("has one held-out claim with no unwritten refusal", () => {
    expect(heldout.some((l) => !l.items.some((i) => i.tray === "needs_letter"))).toBe(true);
  });

  it("puts the request and the refusal 50 or more entries apart in one claim", () => {
    const i = labels.find((l) => l.claimId === "C-0502")!.items.find((x) => x.id === "den-floor")!;
    const num = (id: string) => Number(id.slice(1));
    expect(num(i.entryIds[1]) - num(i.entryIds[0])).toBeGreaterThanOrEqual(50);
  });
});
