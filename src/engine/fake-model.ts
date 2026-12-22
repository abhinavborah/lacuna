import type { z } from "zod";
import type { ModelClient } from "./model";

export type FakeEvent = { kind: string; entryId: string; quote: string; item: string; reason?: string | null; takesBackReason?: boolean };
export type FakeLink = { item: string; entryId: string; quote: string; reason?: string | null };

/**
 * A model for tests. It reads the ids from the prompt, so it only reports events for entries in the window.
 * `events(ids, call)` answers an extract call. `links` are the letter links, by item label. `leaveOut` drops items from the link answer.
 */
export function fakeModel(opts: { events: (ids: string[], call: number) => FakeEvent[]; links?: FakeLink[]; tokens?: [number, number] | null; leaveOut?: string[] }) {
  const prompts: string[] = [];
  let extractCalls = 0;
  const client: ModelClient = {
    mode: "cli",
    model: "fake",
    async generate<T>(prompt: string, schema: z.ZodType<T>) {
      prompts.push(prompt);
      let out: unknown;
      if (prompt.includes("<file>")) {
        const ids = [...prompt.matchAll(/^(E\d+) \| /gm)].map((m) => m[1]);
        out = { events: opts.events(ids, extractCalls++).map((e) => ({ ...e, reason: e.reason ?? null, takesBackReason: e.takesBackReason ?? false })) };
      } else if (prompt.includes("<events>")) {
        const rows = [...prompt.matchAll(/^(E[\d.]+) \| [\d-]+ \| \w+ \| (.*?) \| "/gm)].map((m) => ({ ref: m[1], label: m[2] }));
        const labels = [...new Set(rows.map((r) => r.label))].filter((l) => !opts.leaveOut?.includes(l));
        out = {
          items: labels.map((name) => ({ name, events: rows.filter((r) => r.label === name).map((r) => r.ref) })),
          letterLinks: (opts.links ?? []).map((l) => ({ item: l.item, entryId: l.entryId, quote: l.quote, reason: l.reason ?? null })),
        };
      } else out = { picks: [] };
      const t = opts.tokens === undefined ? [100, 50] : opts.tokens;
      return { value: schema.parse(out), inputTokens: t ? t[0] : null, outputTokens: t ? t[1] : null };
    },
  };
  return { client, prompts };
}
