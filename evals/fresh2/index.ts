import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import { c0801 } from "./c0801";
import { c0802 } from "./c0802";
import { c0803 } from "./c0803";
import { c0804 } from "./c0804";
import type { FreshClaim, LetterKey } from "./util";

export type { LetterKey } from "./util";

export const fresh: FreshClaim[] = [c0801, c0802, c0803, c0804];
export const claims: ClaimFile[] = fresh.map((f) => f.claim);
export const labels: ClaimLabel[] = fresh.map((f) => f.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(fresh.map((f) => [f.claim.id, f.key]));
