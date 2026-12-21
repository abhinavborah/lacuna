import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import type { LetterKey } from "./kit";
import * as c0901 from "./c0901";
import * as c0902 from "./c0902";
import * as c0903 from "./c0903";
import * as c0904 from "./c0904";

export type { LetterKey } from "./kit";

/** Every claim module, for the contract test. */
export const modules = [c0901, c0902, c0903, c0904];

export const claims: ClaimFile[] = modules.map((m) => m.claim);
export const labels: ClaimLabel[] = modules.map((m) => m.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(modules.map((m) => [m.claim.id, m.key]));
