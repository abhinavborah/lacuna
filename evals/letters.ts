// Practice test of the whole job: from the claim file to a letter that a person can approve.
// Run: node --import ./evals/register.mjs evals/letters.ts <run number> [claim ids]
// Writes one JSON file per claim, method and run in evals/letters. A finished file is never run again.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import type { ClaimFile, Item } from "@/contract";
import { draftLetter, reviewNotice } from "@/engine/draft";
import { createMasker } from "@/engine/mask";
import { getModel, type ModelClient } from "@/engine/model";
import { runClaim } from "@/engine/pipeline";
import type { Group } from "@/engine/sort";
import { plainPrompt, PlainSchema } from "./baseline";
import { claims, labels } from "./dataset";

/** The results folder, for example ROUND=letters-2. */
const ROUND = process.env.ROUND ?? "letters-1";

export type LetterItem = {
  name: string;
  entryIds: string[];
  quote: string;
  quoteEntryId: string;
  amount: number | null;
  reason: string;
  provisionId: string | null;
  provisionQuote: string;
  application: string;
};
export type LetterRun = {
  claimId: string;
  method: "lacuna" | "plain";
  run: number;
  items: LetterItem[];
  reviewNotice: string;
  timeLimit: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  /** Lacuna only, and missing in older files: the joined items with each event's reason (sortItems input), and every item with its tray. */
  engine?: { groups: Group[]; items: Item[] };
};

const PlainLetters = z.object({
  items: z.array(
    PlainSchema.shape.items.element.extend({
      amount: z.number().nullable(),
      reason: z.string(),
      provisionId: z.string().nullable(),
      provisionQuote: z.string(),
      application: z.string(),
    }),
  ),
  reviewNotice: z.string(),
  timeLimit: z.string(),
});

/** The old plain prompt with the whole rubric added, so that both methods know what a good letter holds. */
const letterPrompt = (claim: ClaimFile, lines: string) => `${plainPrompt(claim, lines)}

For each item that you list, also prepare the refusal letter:
- amount: the dollars that the policyholder asked for this item. Null when the file gives none.
- reason: every reason that the file gives for this refusal, and only those. If a later entry takes a reason back, do not use it. If the file gives no reason, leave it empty. An invented reason is the worst mistake.
- provisionId: the one policy provision that the reason rests on. Null when none fits or the reason is empty.
- provisionQuote: one short span copied word for word from that provision.
- application: one or two plain sentences to the policyholder that link the reason to the words of the provision. Add no new fact, number or promise. Empty when the reason is empty.

For the claim, also write:
- reviewNotice: tell the policyholder that the state insurance department can review the decision, with its address and telephone number. The contact on record is: ${reviewNotice(claim.state)} Keep any empty field in brackets. Do not guess an address.
- timeLimit: tell the policyholder that there is a time limit to sue. If the policy text below does not give the date, write [date]. Do not guess it.

<policy>
${claim.policy.provisions.map((p) => `- ${p.id} | ${p.section}, ${p.title} | ${p.text}`).join("\n")}
</policy>`;

/** Counts tokens, and keeps the error that draftLetter hides from a user. */
function counted(model: ModelClient) {
  const t = { inputTokens: 0, outputTokens: 0, errors: [] as string[] };
  const client: ModelClient = {
    ...model,
    async generate(prompt, schema, signal) {
      try {
        const r = await model.generate(prompt, schema, signal);
        t.inputTokens += r.inputTokens ?? 0;
        t.outputTokens += r.outputTokens ?? 0;
        return r;
      } catch (e) {
        t.errors.push(String(e));
        throw e;
      }
    },
  };
  return { client, t };
}

async function lacuna(claim: ClaimFile, model: ModelClient) {
  let groups: Group[] = [];
  const out = await runClaim(claim, { model, onGroups: (g) => (groups = g) });
  const items = out.items.filter((i) => i.tray === "needs_letter");
  const draft = await draftLetter(claim, items, { model });
  return {
    reviewNotice: draft.reviewNotice,
    timeLimit: draft.timeLimit,
    items: items.map((i, n): LetterItem => {
      const s = draft.sections[n];
      const no = i.events.filter((e) => e.kind === "refusal" || e.kind === "stop" || e.kind === "part_payment").at(-1) ?? i.events.at(-1);
      return { name: i.name, entryIds: [...new Set(i.events.map((e) => e.entryId))], quote: no?.quote ?? "", quoteEntryId: no?.entryId ?? "", amount: i.amountAsked, reason: s.reason, provisionId: s.provisionId, provisionQuote: s.provisionQuote, application: s.application };
    }),
    engine: { groups, items: out.items },
  };
}

/** PLAIN=naive: what a person would type, with no decision rules. Saved as method "plain" so the judge and report stay the same. */
const naivePrompt = (claim: ClaimFile, lines: string) => `Here is an insurance claim file and the policy. Find every item the insurer refused, stopped or paid only in part, where no letter was sent to the policyholder explaining why. For each one, draft the refusal letter.

<file>
${lines}
</file>

<policy>
${claim.policy.provisions.map((p) => `- ${p.id} | ${p.section}, ${p.title} | ${p.text}`).join("\n")}
</policy>`;

async function plain(claim: ClaimFile, model: ModelClient) {
  const m = createMasker();
  const lines = claim.entries.map((e) => `${e.id} | ${e.date} | ${e.kind}${e.letterId ? ` ${e.letterId}` : ""} | ${e.author} | ${m.mask(e.text)}`).join("\n");
  const { value } = await model.generate((process.env.PLAIN === "naive" ? naivePrompt : letterPrompt)(claim, lines), PlainLetters);
  const u = (s: string) => m.unmask(s).trim();
  return { ...value, items: value.items.map((i): LetterItem => ({ ...i, name: u(i.name), quote: u(i.quote), reason: u(i.reason), provisionQuote: i.provisionQuote.trim(), application: u(i.application) })) };
}

if (process.argv[1]?.endsWith("letters.ts")) {
  delete process.env.ANTHROPIC_API_KEY; // the cli mode only
  const model = getModel();
  if (!model || model.mode !== "cli") throw new Error("The cli model is not available");
  const run = Number(process.argv[2]);
  if (!(run >= 1)) throw new Error("Give a run number");
  const only = process.argv.slice(3);
  mkdirSync(new URL(`./${ROUND}`, import.meta.url), { recursive: true });
  const jobs = labels.filter((l) => !only.length || only.includes(l.claimId)).flatMap((l) => (["lacuna", "plain"] as const).map((method) => ({ id: l.claimId, method })));
  const work = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const file = new URL(`./${ROUND}/${j.method}-${j.id}-${run}.json`, import.meta.url);
      if (existsSync(file)) continue;
      const claim = claims.find((c) => c.id === j!.id)!;
      const { client, t } = counted(model);
      const t0 = Date.now();
      try {
        const out = await (j.method === "lacuna" ? lacuna : plain)(claim, client);
        if (t.errors.length) throw new Error(t.errors[0]);
        const saved: LetterRun = { claimId: claim.id, method: j.method, run, ...out, inputTokens: t.inputTokens, outputTokens: t.outputTokens, durationMs: Date.now() - t0 };
        writeFileSync(file, JSON.stringify(saved, null, 2));
        console.log(`saved ${j.method} ${j.id} run ${run}`);
      } catch (e) {
        console.log(`FAILED ${j.method} ${j.id} run ${run}: ${e}`);
        process.exitCode = 1;
      }
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}
