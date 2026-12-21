import "server-only";
import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { applyDecisions, type ClaimFile, type Decision, type DecisionInput, type Item, type RunResult, type SeenItem } from "@/contract";
import { getDb, seed } from "./client";
import { claims, decisions, runs } from "./schema";

export type ClaimRecord = {
  file: ClaimFile;
  source: "seed" | "import";
  /** The newest run. Null when nobody has read the claim yet. */
  run: RunResult | null;
  /** Oldest first. */
  decisions: Decision[];
  /** Items of the run with the decisions applied. Empty when there is no run. */
  items: Item[];
};

const toDecision = (r: typeof decisions.$inferSelect): Decision => ({
  id: r.id,
  claimId: r.claimId,
  itemIds: r.itemIds,
  action: r.action,
  note: r.note,
  draft: r.draft ?? undefined,
  seen: r.seen,
  createdAt: new Date(r.createdAt).toISOString(),
});

function toRecord(c: typeof claims.$inferSelect, run: RunResult | null, ds: Decision[]): ClaimRecord {
  return { file: c.file, source: c.source, run, decisions: ds, items: run ? applyDecisions(run.items, ds) : [] };
}

export async function listClaims(): Promise<ClaimRecord[]> {
  const db = await getDb();
  const [cs, rs, ds] = await Promise.all([
    db.select().from(claims).orderBy(claims.id),
    db.selectDistinctOn([runs.claimId]).from(runs).orderBy(runs.claimId, desc(runs.finishedAt)),
    db.select().from(decisions).orderBy(decisions.createdAt),
  ]);
  const runOf = new Map(rs.map((r) => [r.claimId, r.result]));
  const all = ds.map(toDecision);
  return cs.map((c) => toRecord(c, runOf.get(c.id) ?? null, all.filter((d) => d.claimId === c.id)));
}

export async function getClaim(id: string): Promise<ClaimRecord | null> {
  const db = await getDb();
  const [c] = await db.select().from(claims).where(eq(claims.id, id));
  if (!c) return null;
  const [r] = await db.select().from(runs).where(eq(runs.claimId, id)).orderBy(desc(runs.finishedAt)).limit(1);
  return toRecord(c, r?.result ?? null, await listDecisions(id));
}

/** Oldest first. All claims when no id is given. */
export async function listDecisions(claimId?: string): Promise<Decision[]> {
  const db = await getDb();
  const rows = await db.select().from(decisions).where(claimId ? eq(decisions.claimId, claimId) : undefined).orderBy(decisions.createdAt);
  return rows.map(toDecision);
}

/** Fails when the id is already in use. */
export async function addClaim(file: ClaimFile) {
  const db = await getDb();
  await db.insert(claims).values({ id: file.id, source: "import", file });
}

export async function addRun(result: RunResult) {
  const db = await getDb();
  await db.insert(runs).values({ id: result.id, claimId: result.claimId, result, finishedAt: result.finishedAt });
}

export async function addDecision({ claimId, itemIds, action, note, draft }: DecisionInput, seen: SeenItem[]): Promise<Decision> {
  const db = await getDb();
  const [row] = await db.insert(decisions).values({ claimId, itemIds, action, note, draft, seen, id: randomUUID(), createdAt: new Date().toISOString() }).returning();
  return toDecision(row);
}

/** Puts the demo back to its first state: no imports, no decisions, saved runs only. */
export async function resetDemo() {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.delete(claims);
    await seed(tx as unknown as Awaited<ReturnType<typeof getDb>>);
  });
}
