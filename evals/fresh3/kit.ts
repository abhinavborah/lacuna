import * as b from "@/data/build";
import type { Planted } from "@/data/build";

/** What a good letter for one needs_letter item must hold. */
export type LetterKey = { reason: string | null; soft?: true; provisions: (string | null)[]; amounts: (number | null)[] };

export const OLD_KINDS = ["implied", "partial_letter", "later_promise", "two_names", "short_pay", "turned"] as const;
export const NEW_KINDS = ["claw_back", "multi_turn", "reason_replaced", "conditional", "bundle_line", "amount_revised", "late_entry", "three_names"] as const;

type Mk = (n: number, key: string, date: string, text: string, amount?: number) => Planted;
const at = (f: Mk) => (key: string, date: string, text: string, amount?: number) => f(0, key, date, text, amount);

// The same entry makers as build.ts, without n. lay() sets n.
export const note = at(b.note);
export const call = at(b.call);
export const phCall = at(b.phCall);
export const phMail = at(b.phMail);
export const adjMail = at(b.adjMail);
export const vMail = at(b.vMail);
export const invoice = at(b.invoice);
export const pay = at(b.pay);
export const sys = at(b.sys);
export const letter = (key: string, date: string, letterId: string, text: string, amount?: number) => b.letter(0, key, date, letterId, text, amount);

const JITTER = [0, 2, -1, 1, -2];

/** Spreads total minus the planted count as noise over the whole file, with a fixed jitter. */
export function lay(planted: Planted[], total: number): { planted: Planted[]; tail: number } {
  const noise = total - planted.length;
  const base = Math.floor(noise / (planted.length + 1));
  const step = Math.max(1, Math.floor(base / 3));
  const out = planted.map((p, i) => ({ ...p, n: Math.max(0, base + JITTER[i % JITTER.length] * step) }));
  const tail = noise - out.reduce((s, p) => s + p.n, 0);
  if (tail < 0) throw new Error(`lay: tail ${tail} < 0`);
  return { planted: out, tail };
}
