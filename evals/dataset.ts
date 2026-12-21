import type { ClaimFile } from "@/contract";
import { seedClaims } from "@/data";
import { labels as seedLabels, type ClaimLabel } from "@/data/labels";
import { letterKey as practiceKey, type LetterKey } from "./letter-key";

export type Dataset = { claims: ClaimFile[]; labels: ClaimLabel[]; letterKey: Record<string, Record<string, LetterKey>> };

/** SET=fresh or SET=fresh2 takes a set of new claims. The default is the 8 practice claims. */
export const SET = process.env.SET ?? "practice";
const load = async (): Promise<Dataset> => {
  if (SET === "practice") return { claims: seedClaims, labels: seedLabels.filter((l) => l.split === "heldout"), letterKey: practiceKey };
  const file = `./${SET}/index.ts`;
  return (await import(file)) as Dataset;
};
export const { claims, labels, letterKey } = await load();
