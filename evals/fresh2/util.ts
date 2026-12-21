import { build, item, type ClaimLabel, type Meta, type Planted } from "@/data/build";
import type { ClaimFile } from "@/contract";

/** What a correct letter for one needs_letter item must hold. */
export type LetterKey = { reason: string | null; soft?: true; provisions: (string | null)[]; amounts: (number | null)[] };

type ItemSpec = ReturnType<typeof item>;

export type FreshClaim = { claim: ClaimFile; label: ClaimLabel; key: Record<string, LetterKey>; planted: Planted[]; peril: Meta["peril"] };

/**
 * Builds a claim of exactly `total` entries. The `n` of each planted entry is
 * set here, so the planted entries spread over the whole file in uneven gaps.
 */
export function make(meta: Omit<Meta, "tail">, total: number, planted: Planted[], specs: ItemSpec[], key: Record<string, LetterKey>): FreshClaim {
  const keys = planted.map((p) => p.key);
  if (new Set(keys).size !== keys.length) throw new Error(`${meta.id}: duplicate planted key`);
  const noise = total - planted.length;
  const w = Array.from({ length: planted.length + 1 }, (_, i) => 1 + 0.6 * Math.sin(i * 1.7 + meta.id.length + Number(meta.id.slice(-2))));
  const sum = w.reduce((a, b) => a + b, 0);
  const gaps = w.map((x) => Math.floor((noise * x) / sum));
  const spread = planted.map((p, i) => ({ ...p, n: gaps[i] }));
  const tail = noise - gaps.slice(0, -1).reduce((a, b) => a + b, 0);
  const { claim, label } = build({ ...meta, tail }, spread, specs, "heldout");
  return { claim, label, key, planted: spread, peril: meta.peril };
}
