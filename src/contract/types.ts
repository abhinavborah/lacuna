import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const EntrySchema = z.object({
  id: z.string().regex(/^E\d+$/),
  date: isoDate,
  kind: z.enum(["note", "call", "email", "letter", "payment", "invoice", "system"]),
  author: z.enum(["adjuster", "policyholder", "vendor", "system"]),
  text: z.string().min(1),
  /** Dollars. Only on payments and invoices, or when the entry states one amount. */
  amount: z.number().nonnegative().optional(),
  /** Set on every entry of kind "letter", for example "L1". */
  letterId: z.string().optional(),
});

export const ProvisionSchema = z.object({
  id: z.string(),
  section: z.string(),
  title: z.string(),
  /** Exact synthetic form text. A letter must quote a part of it word for word. */
  text: z.string(),
});

export const ClaimFileSchema = z
  .object({
    id: z.string().regex(/^[A-Z]-[A-Z0-9]+$/),
    title: z.string(),
    state: z.string().length(2),
    /** What the claim system says. A claim can be "paid" and still hold a refusal. */
    status: z.enum(["open", "paid", "closed"]),
    lossDate: isoDate,
    noticeDate: isoDate,
    /** Days are counted up to this date, not up to today. */
    runDate: isoDate,
    policy: z.object({ form: z.string(), provisions: z.array(ProvisionSchema).min(1) }),
    entries: z.array(EntrySchema).min(1),
  })
  .refine((c) => new Set(c.entries.map((e) => e.id)).size === c.entries.length, "Entry ids must be unique");

export const EventSchema = z.object({
  kind: z.enum(["request", "refusal", "stop", "part_payment", "payment", "approval", "withdrawal", "pending"]),
  entryId: z.string(),
  date: isoDate,
  /** Word for word from the entry. */
  quote: z.string().min(1),
  /** True when the entry says that a reason given earlier for the item was wrong or is withdrawn. Absent means no. */
  takesBackReason: z.boolean().optional(),
});

export const LetterLinkSchema = z.object({
  letterId: z.string(),
  entryId: z.string(),
  quote: z.string().min(1),
  /** False when the letter refuses the item but gives no reason. */
  namesReason: z.boolean(),
});

export const TRAYS = [
  "needs_letter",
  "cannot_tell",
  "letter_sent",
  "closed",
  "counsel",
  "fraud",
  "rejected",
  "error",
] as const;
export const TraySchema = z.enum(TRAYS);

export const ItemSchema = z.object({
  /** Slug, unique in the claim, for example "meals". */
  id: z.string(),
  name: z.string(),
  tray: TraySchema,
  /** One short line, for example "Refused by phone, 19 Jan". */
  whatHappened: z.string(),
  events: z.array(EventSchema),
  letterLinks: z.array(LetterLinkSchema),
  amountAsked: z.number().nullable(),
  amountPaid: z.number().nullable(),
  /** The part that is refused or short. Null when the file states no amount. */
  amountOpen: z.number().nullable(),
  /** From the request, or from the stop or part payment when there is no request. */
  days: z.number().int().nullable(),
  flags: z.array(z.enum(["may_be_late", "ask_counsel", "conflict", "turned"])),
  /** How often the file repeats the same request. Repeats never make a second row. */
  repeatCount: z.number().int().min(1),
  /** Null when no entry gives a reason. The model never writes one. */
  reason: z.object({ text: z.string(), entryId: z.string() }).nullable(),
});

export const RunStatsSchema = z.object({
  entries: z.number().int(),
  windows: z.number().int(),
  modelCalls: z.number().int(),
  /** Events thrown away because the quote was not in the entry. */
  droppedQuotes: z.number().int(),
  inputTokens: z.number().int().nullable(),
  outputTokens: z.number().int().nullable(),
  costUsd: z.number().nullable(),
  durationMs: z.number().int(),
});

export const RunResultSchema = z.object({
  id: z.string(),
  claimId: z.string(),
  /** "example" is hand written by a person. It is never shown as model output. */
  mode: z.enum(["cli", "api", "example"]),
  model: z.string(),
  startedAt: z.string(),
  finishedAt: z.string(),
  items: z.array(ItemSchema),
  stats: RunStatsSchema,
  errors: z.array(z.string()),
});

export const STEPS = [
  { id: "pull", label: "Read the claim file", by: "rule" },
  { id: "mask", label: "Hide names and contacts", by: "rule" },
  { id: "split", label: "Split into windows", by: "rule" },
  { id: "extract", label: "Find requests and answers", by: "model" },
  { id: "verify", label: "Check each quote", by: "rule" },
  { id: "link", label: "Join requests, answers and letters", by: "model" },
  { id: "sort", label: "List what has no letter", by: "rule" },
] as const;
export const StepIdSchema = z.enum(STEPS.map((s) => s.id));

/** POST /api/run sends one of these per line (NDJSON). */
export const RunEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), runId: z.string(), claimId: z.string(), replay: z.boolean() }),
  z.object({
    type: z.literal("step"),
    step: StepIdSchema,
    status: z.enum(["running", "done", "failed"]),
    /** Real counts only, for example "8 windows of 30 entries". */
    detail: z.string(),
    /** 0 to 1, only when the step has a real total. */
    progress: z.number().min(0).max(1).optional(),
  }),
  z.object({ type: z.literal("found"), entryId: z.string(), kind: EventSchema.shape.kind, quote: z.string() }),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({ type: z.literal("finish"), result: RunResultSchema }),
]);

export const RunRequestSchema = z.object({
  claimId: z.string(),
  /** "replay" sends the stored run again and is labelled as a replay. */
  mode: z.enum(["live", "replay"]),
});

export const DraftSectionSchema = z.object({
  itemId: z.string(),
  itemName: z.string(),
  /** The first sentence for this item, from `openingLine`. The server checks it, so a letter cannot say more than the file shows. */
  opening: z.string(),
  reason: z.string().max(2000),
  /** An entry id, or "supervisor" when a person typed it. Null when the reason is empty. */
  reasonSource: z.string().nullable(),
  provisionId: z.string().nullable(),
  /** Must be a word for word part of the provision text. */
  provisionQuote: z.string().max(4000),
  /** One or two sentences that say how the provision applies to this item. Empty when the file gives no reason. */
  application: z.string().max(2000).default(""),
  /** A person ticks this. Code cannot tell if a provision fits. */
  provisionFits: z.boolean(),
});
export const DraftSchema = z.object({
  claimId: z.string(),
  sections: z.array(DraftSectionSchema).max(100),
  reviewNotice: z.string().max(2000),
  /** The last day for a lawsuit. A person fills in the date: it depends on the policy and the law. */
  timeLimit: z.string().max(2000).default(""),
});

export const ACTIONS = [
  "approve_letter",
  "pay_instead",
  "correct_claim",
  "reject_row",
  "send_to_counsel",
  "send_to_fraud",
  "not_now",
] as const;
export const DecisionInputSchema = z
  .object({
    claimId: z.string(),
    itemIds: z.array(z.string()).min(1).max(100),
    /** What the person saw. The server refuses the decision when the claim has changed since then. */
    runId: z.string(),
    lastDecisionId: z.string().nullable(),
    action: z.enum(ACTIONS),
    note: z.string().trim().max(2000),
    draft: DraftSchema.optional(),
  })
  .refine((d) => !NOTE_REQUIRED.has(d.action) || d.note.length > 0, { path: ["note"], message: "Give a reason" })
  .refine((d) => d.action !== "approve_letter" || d.draft, { path: ["draft"], message: "A letter is required" });
export const NOTE_REQUIRED: ReadonlySet<string> = new Set(["reject_row", "send_to_counsel", "send_to_fraud", "correct_claim"]);

export type Entry = z.infer<typeof EntrySchema>;
export type Provision = z.infer<typeof ProvisionSchema>;
export type ClaimFile = z.infer<typeof ClaimFileSchema>;
export type ClaimEvent = z.infer<typeof EventSchema>;
export type LetterLink = z.infer<typeof LetterLinkSchema>;
export type Tray = z.infer<typeof TraySchema>;
export type Item = z.infer<typeof ItemSchema>;
export type RunStats = z.infer<typeof RunStatsSchema>;
export type RunResult = z.infer<typeof RunResultSchema>;
export type StepId = z.infer<typeof StepIdSchema>;
export type RunEvent = z.infer<typeof RunEventSchema>;
export type Draft = z.infer<typeof DraftSchema>;
export type DraftSection = z.infer<typeof DraftSectionSchema>;
export type Action = (typeof ACTIONS)[number];
export type DecisionInput = z.infer<typeof DecisionInputSchema>;
/** The item as it was when the decision was made. The record must not change when a later run changes the item. */
export type SeenItem = { itemId: string; name: string; answers: string[] };
export type Decision = Omit<DecisionInput, "runId" | "lastDecisionId"> & { id: string; createdAt: string; seen: SeenItem[] };
