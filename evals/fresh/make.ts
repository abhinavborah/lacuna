import type { ClaimFile } from "@/contract";
import { build, type ClaimLabel, item, type Meta, type Planted } from "@/data/build";

export type LetterKey = { reason: string | null; soft?: true; provisions: (string | null)[]; amounts: (number | null)[] };

export const NEED_KINDS = ["implied", "partial_letter", "later_promise", "two_names", "short_pay", "turned"] as const;
export type NeedKind = (typeof NEED_KINDS)[number];

type Need = {
  kind: NeedKind;
  id: string;
  name: string;
  /** Planted keys about the item, separated by spaces. */
  keys: string;
  /** The planted key of the refusal, the stop or the short payment. */
  no: string;
  note: string;
  aliases?: string[];
} & LetterKey;

export type FreshClaim = {
  claim: ClaimFile;
  label: ClaimLabel;
  letterKey: Record<string, LetterKey>;
  /** Item id to the id of the entry that refuses, stops or short pays it. */
  refusals: Record<string, string>;
};

/** `n` in the planted entries and `meta.tail` are weights here. They are scaled so that the claim has `total` entries. */
export function fresh(meta: Meta, total: number, planted: Planted[], needs: Need[], traps: ReturnType<typeof item>[]): FreshClaim {
  const weights = [...planted.map((p) => p.n), meta.tail];
  const sum = weights.reduce((a, b) => a + b, 0);
  const noise = total - planted.length;
  let seen = 0;
  const scaled = weights.map((w) => {
    const before = Math.round((seen * noise) / sum);
    seen += w;
    return Math.round((seen * noise) / sum) - before;
  });
  const { claim, label } = build(
    { ...meta, tail: scaled[planted.length] },
    planted.map((p, i) => ({ ...p, n: scaled[i] })),
    [...needs.map((x) => item(x.id, x.name, "needs_letter", x.keys, `[${x.kind}] ${x.note}`, x.aliases)), ...traps],
    "heldout",
  );
  const letterKey: FreshClaim["letterKey"] = {};
  const refusals: FreshClaim["refusals"] = {};
  for (const x of needs) {
    letterKey[x.id] = { reason: x.reason, ...(x.soft ? { soft: true as const } : {}), provisions: x.provisions, amounts: x.amounts };
    const at = x.keys.split(" ").indexOf(x.no);
    if (at < 0) throw new Error(`${meta.id}: ${x.id} does not list its refusal ${x.no}`);
    refusals[x.id] = label.items.find((i) => i.id === x.id)!.entryIds[at];
  }
  return { claim, label, letterKey, refusals };
}
