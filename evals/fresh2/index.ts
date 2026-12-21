import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import { c0801 } from "./c0801";
import { c0802 } from "./c0802";
import { c0803 } from "./c0803";
import { c0804 } from "./c0804";
import { c0805 } from "./c0805";
import { c0806 } from "./c0806";
import { c0807 } from "./c0807";
import { c0808 } from "./c0808";
import { c0809 } from "./c0809";
import { c0810 } from "./c0810";
import { c0811 } from "./c0811";
import { c0812 } from "./c0812";
import type { FreshClaim, LetterKey } from "./util";

export type { LetterKey } from "./util";

export const fresh: FreshClaim[] = [c0801, c0802, c0803, c0804, c0805, c0806, c0807, c0808, c0809, c0810, c0811, c0812];
export const claims: ClaimFile[] = fresh.map((f) => f.claim);
export const labels: ClaimLabel[] = fresh.map((f) => f.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(fresh.map((f) => [f.claim.id, f.key]));
