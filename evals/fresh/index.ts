import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import { c0701 } from "./C-0701";
import { c0702 } from "./C-0702";
import { c0703 } from "./C-0703";
import { c0704 } from "./C-0704";
import { c0705 } from "./C-0705";
import { c0706 } from "./C-0706";
import { c0707 } from "./C-0707";
import { c0708 } from "./C-0708";
import { c0709 } from "./C-0709";
import { c0710 } from "./C-0710";
import { c0711 } from "./C-0711";
import { c0712 } from "./C-0712";
import type { FreshClaim, LetterKey } from "./make";

export type { LetterKey } from "./make";

const all: FreshClaim[] = [c0701, c0702, c0703, c0704, c0705, c0706, c0707, c0708, c0709, c0710, c0711, c0712];

export const claims: ClaimFile[] = all.map((c) => c.claim);
export const labels: ClaimLabel[] = all.map((c) => c.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(all.map((c) => [c.claim.id, c.letterKey]));
/** Claim id, then item id, to the id of the entry that refuses, stops or short pays the item. */
export const refusals: Record<string, Record<string, string>> = Object.fromEntries(all.map((c) => [c.claim.id, c.refusals]));
