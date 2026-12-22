import fs from "node:fs";
import path from "node:path";
import fresh from "../../../../evals/letters-fresh-naive-fair/summary.json";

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
export type LetterTest = { id: string; label: string; title: string; engine: string; data: LetterSummary };

/** Newest first. A folder that does not exist yet is skipped, so a new test needs no code change. */
const FOLDERS = ["letters-fresh3-naive-fair", "letters-fresh2-naive-fair", "letters-fresh-naive-fair"];
/** Each set has its own 12 claims. The tab name says which set it is. */
const SET: Record<string, string> = { "letters-fresh3-naive-fair": "Set 3", "letters-fresh2-naive-fair": "Set 2", "letters-fresh-naive-fair": "Set 1" };
/** The Lacuna engine each set tested. Each version was frozen before its set was read. */
const ENGINE: Record<string, string> = { "letters-fresh3-naive-fair": "Lacuna v3", "letters-fresh2-naive-fair": "Lacuna v2", "letters-fresh-naive-fair": "Lacuna v1" };

function read(dir: string): LetterSummary | null {
  if (dir === "letters-fresh-naive-fair") return fresh as unknown as LetterSummary;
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
    return [{ id: dir, label: SET[dir], title: `${SET[dir]}: test on ${n} new synthetic claims`, engine: ENGINE[dir], data }];
  }).map((t, i) => (i === 0 ? { ...t, label: `${t.label} (newest)` } : t));
}

export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
