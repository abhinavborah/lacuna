import { EntrySchema } from "@/contract";

const KINDS: readonly string[] = EntrySchema.shape.kind.options;
const AUTHORS: readonly string[] = EntrySchema.shape.author.options;

export type LineProblem = { line: number; message: string };
/** One non-blank line, split into its parts, with its problem if it has one. */
export type LineRow = { line: number; date: string; kind: string; author: string; text: string; problem?: string };

/** One entry per line: `YYYY-MM-DD | kind | author | text`. Blank lines are skipped. The text may hold "|". */
export function checkLines(text: string): { count: number; problems: LineProblem[]; rows: LineRow[] } {
  let count = 0;
  const problems: LineProblem[] = [];
  const rows: LineRow[] = [];
  text.split(/\r?\n/).forEach((raw, n) => {
    if (!raw.trim()) return;
    count++;
    const line = n + 1;
    const [date, kind, author, ...rest] = raw.split("|").map((s) => s.trim());
    const body = rest.join("|").trim();
    const row: LineRow = { line, date, kind: kind ?? "", author: author ?? "", text: body };
    rows.push(row);
    const fail = (message: string) => { row.problem = message; problems.push({ line, message }); };
    if (rest.length === 0) return fail("Use four parts: date | kind | author | text");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return fail("The date must look like 2027-01-14");
    if (!KINDS.includes(kind)) return fail(`The kind must be one of: ${KINDS.join(", ")}`);
    if (!AUTHORS.includes(author)) return fail(`The author must be one of: ${AUTHORS.join(", ")}`);
    if (!body) fail("The text is empty");
  });
  return { count, problems, rows };
}

/** Synthetic. One refusal, the meals, has no letter. */
export const SAMPLE = {
  title: "Pipe burst, kitchen and hall",
  state: "OH",
  status: "paid",
  lossDate: "2027-02-03",
  noticeDate: "2027-02-04",
  runDate: "2027-04-20",
  lines: [
    "2027-02-04 | call | policyholder | Pipe burst in the kitchen wall. Water in the hall. Home is not safe to sleep in.",
    "2027-02-04 | note | adjuster | Claim opened. Told the policyholder to keep all receipts.",
    "2027-02-06 | payment | system | Hotel 4 to 11 Feb paid under additional living expense, $1,120.",
    "2027-02-09 | call | policyholder | Asked if the family can claim meals while in the hotel. About $60 a day.",
    "2027-02-09 | call | adjuster | Told the policyholder meals are not covered. No letter was written.",
    "2027-02-12 | invoice | vendor | Dry-out invoice for the kitchen and hall, $3,450.",
    "2027-02-14 | payment | system | Dry-out invoice paid, $3,450.",
    "2027-02-20 | email | policyholder | Please replace the kitchen floor. The estimate is $2,900.",
    "2027-02-24 | letter | adjuster | We are unable to pay for the kitchen floor, $2,900. The floor was repaired by the dry-out vendor.",
    "2027-03-05 | note | adjuster | Policyholder called twice about the meals. Same answer as before.",
    "2027-03-18 | payment | system | Floor repair part paid, $1,100.",
    "2027-04-02 | note | adjuster | Claim marked paid in the system.",
  ].join("\n"),
};
