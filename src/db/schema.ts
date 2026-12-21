import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { Action, ClaimFile, Draft, RunResult, SeenItem } from "@/contract";

export const claims = pgTable("claims", {
  id: text().primaryKey(),
  source: text().$type<"seed" | "import">().notNull(),
  file: jsonb().$type<ClaimFile>().notNull(),
  createdAt: timestamp({ withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

export const runs = pgTable(
  "runs",
  {
    id: text().primaryKey(),
    claimId: text().notNull().references(() => claims.id, { onDelete: "cascade" }),
    result: jsonb().$type<RunResult>().notNull(),
    finishedAt: timestamp({ withTimezone: true, mode: "string" }).notNull(),
  },
  (t) => [index().on(t.claimId, t.finishedAt)],
);

/** Append only. No code updates or deletes a row, except the demo reset. */
export const decisions = pgTable(
  "decisions",
  {
    id: text().primaryKey(),
    claimId: text().notNull().references(() => claims.id, { onDelete: "cascade" }),
    itemIds: jsonb().$type<string[]>().notNull(),
    action: text().$type<Action>().notNull(),
    note: text().notNull(),
    draft: jsonb().$type<Draft>(),
    /** The items as the person saw them. */
    seen: jsonb().$type<SeenItem[]>().notNull().default([]),
    createdAt: timestamp({ withTimezone: true, mode: "string" }).notNull(),
  },
  (t) => [index().on(t.claimId, t.createdAt)],
);
