import fs from "node:fs";
import path from "node:path";
import fresh from "../../../../evals/letters-fresh/summary.json";

type Side = {
  ready: number[];
  items: number;
  readyInEveryRun: number;
  sameResult: number;
  invented: number;
  falseRows: number;
  checks: Record<string, number>;
  itemRuns: number;
  kinds?: Record<string, { found: number; ready: number; of: number }>;
  costUsd: number;
  minutes: number;
};
export type LetterSummary = { lacuna: Side; plain: Side; paired: { readyByClaim: { lacuna: Record<string, number>; plain: Record<string, number> }; diffs: number[]; p: number } };
export type LetterTest = { id: string; label: string; title: string; data: LetterSummary };

/** Newest first. A folder that does not exist yet is skipped, so a new test needs no code change. */
const FOLDERS = ["letters-fresh2", "letters-fresh"];
/** Added to the tab name when two tests have the same size. */
const SET: Record<string, string> = { "letters-fresh2": ", set 2", "letters-fresh": "" };

function read(dir: string): LetterSummary | null {
  if (dir === "letters-fresh") return fresh as unknown as LetterSummary;
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), "evals", dir, "summary.json"), "utf8");
    const d = JSON.parse(raw) as LetterSummary;
    return d?.lacuna && d?.plain && d?.paired ? d : null;
  } catch {
    return null;
  }
}

export function letterTests(): LetterTest[] {
  return FOLDERS.flatMap((dir) => {
    const data = read(dir);
    if (!data) return [];
    const n = Object.keys(data.paired.readyByClaim.lacuna).length;
    return [{ id: dir, label: `${n} new claims${SET[dir]}`, title: `Test on ${n} new synthetic claims${SET[dir]}`, data }];
  });
}

export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
