import type { ClaimFile } from "@/contract";
import type { ClaimLabel } from "@/data/build";
import type { LetterKey } from "./kit";
import * as c0901 from "./c0901";
import * as c0902 from "./c0902";
import * as c0903 from "./c0903";
import * as c0904 from "./c0904";
import * as c0905 from "./c0905";
import * as c0906 from "./c0906";
import * as c0907 from "./c0907";
import * as c0908 from "./c0908";
import * as c0909 from "./c0909";
import * as c0910 from "./c0910";
import * as c0911 from "./c0911";
import * as c0912 from "./c0912";

export type { LetterKey } from "./kit";

/** Every claim module, for the contract test. */
export const modules = [c0901, c0902, c0903, c0904, c0905, c0906, c0907, c0908, c0909, c0910, c0911, c0912];

export const claims: ClaimFile[] = modules.map((m) => m.claim);
export const labels: ClaimLabel[] = modules.map((m) => m.label);
export const letterKey: Record<string, Record<string, LetterKey>> = Object.fromEntries(modules.map((m) => [m.claim.id, m.key]));
