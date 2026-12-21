import "server-only";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { seedClaims } from "@/data";
import { savedRuns } from "@/runs";
import { exampleDecisions } from "./examples";
import * as schema from "./schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const migrationsFolder = path.join(process.cwd(), "drizzle");

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // Migrations for a hosted database run once, with `npm run db:migrate`.
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(url, { schema, casing: "snake_case" }) as unknown as Db;
  }
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { PGlite } = await import("@electric-sql/pglite");
  // With no database on a host, the data lives in memory and is lost on a restart.
  const dir = process.env.PGLITE_DIR ?? (process.env.VERCEL ? "memory://" : path.join(process.cwd(), ".data/pg"));
  if (!dir.startsWith("memory:")) mkdirSync(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder });
  return db as unknown as Db;
}

export async function seed(db: Db) {
  if (seedClaims.length)
    await db.insert(schema.claims).values(seedClaims.map((file) => ({ id: file.id, source: "seed" as const, file }))).onConflictDoUpdate({ target: schema.claims.id, set: { file: sql`excluded.file` } });
  if (savedRuns.length)
    await db.insert(schema.runs).values(savedRuns.map((result) => ({ id: result.id, claimId: result.claimId, result, finishedAt: result.finishedAt }))).onConflictDoUpdate({ target: schema.runs.id, set: { result: sql`excluded.result` } });
  // Same rows every time: a restart adds nothing, a reset brings back exactly these.
  await db.insert(schema.decisions).values(exampleDecisions.map((d) => ({ ...d, draft: d.draft ?? null }))).onConflictDoNothing();
}

const store = globalThis as unknown as { __noletterDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  store.__noletterDb ??= connect()
    .then(async (db) => (await seed(db), db))
    .catch((e) => {
      store.__noletterDb = undefined;
      throw e;
    });
  return store.__noletterDb;
}
