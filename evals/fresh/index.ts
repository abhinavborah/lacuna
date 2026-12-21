import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import { c0701 } from "./C-0701";
import { c0702 } from "./C-0702";
import { c0703 } from "./C-0703";
import { c0704 } from "./C-0704";
import type { FreshClaim, LetterKey } from "./make";

export type { LetterKey } from "./make";

const all: FreshClaim[] = [c0701, c0702, c0703, c0704];

export const claims: ClaimFile[] = all.map((c) => c.claim);
export const labels: ClaimLabel[] = all.map((c) => c.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(all.map((c) => [c.claim.id, c.letterKey]));
/** Claim id, then item id, to the id of the entry that refuses, stops or short pays the item. */
export const refusals: Record<string, Record<string, string>> = Object.fromEntries(all.map((c) => [c.claim.id, c.refusals]));
