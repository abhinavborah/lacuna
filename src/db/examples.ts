import { answersIn, type Action, type Decision, type Draft } from "@/contract";
import { seedClaims } from "@/data";
import { draftFromRules } from "@/engine/draft";
import { savedRuns } from "@/runs";

/** Every example decision has an id with this prefix. The marker needs no schema change, and a restart cannot add a second copy. */
export const EXAMPLE_PREFIX = "example-";
export const isExample = (id: string) => id.startsWith(EXAMPLE_PREFIX);

/** A synthetic name, so nobody reads the examples as real use. */
const REVIEWER = "Example reviewer";

type Spec = { claimId: string; itemId: string; action: Action; note: string; at: string };

// All before the saved runs (21 Dec 2026). None touches the item of the landing demo (C-0502, hall-bath-tile).
const SPECS: Spec[] = [
  { claimId: "C-0502", itemId: "den-flooring", action: "approve_letter", note: "Letter from the file's own reason. Checked the quote against the policy.", at: "2026-12-16T09:40:00.000Z" },
  { claimId: "C-0526", itemId: "tree-removal", action: "pay_instead", note: "The tree fell on the roof, so the removal is part of the covered loss. Paying it.", at: "2026-12-17T14:05:00.000Z" },
  { claimId: "C-0517", itemId: "cabinets", action: "send_to_counsel", note: "The refusal may conflict with the policy wording. Counsel to read it first.", at: "2026-12-18T11:20:00.000Z" },
  { claimId: "C-0388", itemId: "hall-carpet", action: "correct_claim", note: "Part payment is on the file but the moisture check is not. Ask the adjuster to add it.", at: "2026-12-19T16:30:00.000Z" },
  { claimId: "C-0533", itemId: "shed-roof", action: "reject_row", note: "The refusal is a deductible rule, not a refusal to pay. Not a letter case.", at: "2026-12-20T10:15:00.000Z" },
  { claimId: "C-0556", itemId: "carport", action: "not_now", note: "", at: "2026-12-20T15:50:00.000Z" },
];

function build(s: Spec, n: number): Decision {
  const claim = seedClaims.find((c) => c.id === s.claimId);
  const item = savedRuns.find((r) => r.claimId === s.claimId)?.items.find((i) => i.id === s.itemId);
  if (!claim || !item) throw new Error(`Example decision ${n}: no item ${s.itemId} in ${s.claimId}.`);
  let draft: Draft | undefined;
  if (s.action === "approve_letter") {
    // Built from the rules, no model. A person's part (provision, how it applies, the tick) is filled in as a person would.
    draft = draftFromRules(claim, [item]);
    const provision = claim.policy.provisions[0];
    Object.assign(draft.sections[0], {
      provisionId: provision.id,
      provisionQuote: provision.text.split(". ")[0].replace(/\.$/, "") + ".",
      application: "The meter was clean on three visits and the boards show no loss, so there is no direct physical loss here to pay for.",
      provisionFits: true,
    });
    draft.timeLimit = draft.timeLimit.replace("[date]", "14 August 2028");
  }
  return {
    id: `${EXAMPLE_PREFIX}${n}`,
    claimId: s.claimId,
    itemIds: [s.itemId],
    action: s.action,
    note: `${REVIEWER}: ${s.note || "Looked at it, not ready to decide."}`,
    draft,
    seen: [{ itemId: item.id, name: item.name, answers: answersIn(item) }],
    createdAt: s.at,
  };
}

export const exampleDecisions: Decision[] = SPECS.map((s, i) => build(s, i + 1));
