import { EntrySchema, type ClaimFile, type Entry } from "@/contract";

export const MAX_LINES = 300;
export const MAX_CHARS = 200_000;

export type LineProblem = { line: number; message: string };

/** One small generic form for imported claims. All text is synthetic. */
export const IMPORT_POLICY: ClaimFile["policy"] = {
  form: "Homeowners, synthetic form",
  provisions: [
    { id: "loss-of-use", section: "Section I", title: "Loss of Use", text: "If a covered loss makes the home not fit to live in, we cover any necessary increase in living expenses so that your household can keep its normal standard of living." },
    { id: "settlement", section: "Section I", title: "Loss Settlement", text: "We will pay the reasonable and necessary cost to repair or replace the damaged property, up to the limit that applies." },
    { id: "personal-property", section: "Section I", title: "Personal Property", text: "We cover personal property owned or used by an insured for direct physical loss caused by a covered peril." },
  ],
};

export const validDate = (s: string) => {
  const t = Date.parse(`${s}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
};

/** Lines look like `YYYY-MM-DD | kind | author | text`. The id of an entry is E plus its line number. */
export function parseEntries(text: string): { entries: Entry[]; problems: LineProblem[] } {
  const problems: LineProblem[] = [];
  const entries: Entry[] = [];
  if (text.length > MAX_CHARS) return { entries, problems: [{ line: 1, message: `The text is too long. The limit is ${MAX_CHARS} characters.` }] };
  let seen = 0;
  let letters = 0;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = i + 1;
    if (!lines[i].trim()) continue;
    if (++seen > MAX_LINES) {
      problems.push({ line, message: `Too many lines. The limit is ${MAX_LINES}.` });
      break;
    }
    const raw = lines[i].split("|");
    const [date, kind, author] = raw.map((s) => s.trim());
    const rest = raw.slice(3);
    if (rest.length === 0) {
      problems.push({ line, message: "Use four parts split by |: date, kind, author, text." });
      continue;
    }
    if (!validDate(date)) {
      problems.push({ line, message: `"${date}" is not a date. Use YYYY-MM-DD.` });
      continue;
    }
    const body = rest.join("|").trim(); // keeps a | inside the text
    const candidate: Record<string, unknown> = { id: `E${line}`, date, kind, author, text: body };
    if (kind === "letter") candidate.letterId = `L${letters + 1}`;
    if (kind === "payment" || kind === "invoice") {
      const m = body.match(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)/);
      if (m) candidate.amount = Number(m[1].replace(/,/g, ""));
    }
    const r = EntrySchema.safeParse(candidate);
    if (!r.success) {
      const field = String(r.error.issues[0].path[0] ?? "");
      problems.push({
        line,
        message:
          field === "kind"
            ? `"${kind}" is not a kind. Use note, call, email, letter, payment, invoice or system.`
            : field === "author"
              ? `"${author}" is not an author. Use adjuster, policyholder, vendor or system.`
              : "The text is empty.",
      });
      continue;
    }
    if (kind === "letter") letters++;
    entries.push(r.data);
  }
  if (entries.length === 0 && problems.length === 0) problems.push({ line: 1, message: "Add at least one line." });
  return { entries, problems };
}
