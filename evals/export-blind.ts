// Writes the claims of a set as plain text for a blind labeller: policy plus the planted entries, never the key.
// Run: SET=fresh3 OUT=<dir> node --import ./evals/register.mjs evals/export-blind.ts
import { writeFileSync } from "node:fs";
const SET = process.env.SET ?? "fresh3";
const OUT = process.env.OUT!;
const mod = await import(`./${SET}/index.ts`);
for (const m of mod.modules) {
  const c = m.claim;
  // Planted entries are found by their text, so the export never reads the key or the label.
  const texts = new Set((m.source.planted as { text: string }[]).map((p) => p.text));
  const planted = c.entries.filter((e: { text: string }) => texts.has(e.text));
  const lines = [
    `Claim ${c.id}, ${c.title}, state ${c.state}, ${c.entries.length} entries in the file`,
    "",
    "Policy:",
    ...c.policy.provisions.map((p: { id: string; section: string; title: string; text: string }) => `- ${p.id} | ${p.section}, ${p.title} | ${p.text}`),
    "",
    "Entries about a request, an answer, a payment or a letter:",
    ...planted.map((e: { id: string; date: string; kind: string; author: string; amount?: number | null; text: string }) => [e.id, e.date, e.kind, e.author, ...(e.amount != null ? [`$${e.amount}`] : []), e.text].join(" | ")),
  ];
  writeFileSync(`${OUT}/${c.id}.txt`, lines.join("\n") + "\n");
  console.log(c.id, planted.length, "of", c.entries.length);
}
