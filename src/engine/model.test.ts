import { describe, expect, it } from "vitest";
import { z } from "zod";
import { askTwice, extractJson, getModel } from "./model";

const schema = z.object({ a: z.number() });
const text = (t: string) => ({ text: t, inputTokens: 10, outputTokens: 5 });

describe("extractJson", () => {
  it("reads plain JSON, fenced JSON and JSON inside a sentence", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Here it is: {"a":1} Done.')).toEqual({ a: 1 });
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJson("no json")).toThrow();
  });
});

describe("askTwice", () => {
  it("tries once more on bad JSON and adds the tokens", async () => {
    const notes: string[] = [];
    const r = await askTwice(schema, async (n) => (notes.push(n), text(notes.length === 1 ? "oops" : '{"a":2}')));
    expect(r).toEqual({ value: { a: 2 }, inputTokens: 20, outputTokens: 10 });
    expect(notes[0]).toBe("");
    expect(notes[1]).toContain("not valid JSON");
  });
  it("tries once more when the schema does not match", async () => {
    let n = 0;
    expect((await askTwice(schema, async () => text(++n === 1 ? '{"a":"x"}' : '{"a":3}'))).value).toEqual({ a: 3 });
  });
  it("stops after the second failure", async () => {
    let n = 0;
    await expect(askTwice(schema, async () => (n++, text("bad")))).rejects.toThrow("no usable answer");
    expect(n).toBe(2);
  });
  it("does not try again after an abort", async () => {
    const ac = new AbortController();
    let n = 0;
    await expect(askTwice(schema, async () => (n++, ac.abort(), Promise.reject(new Error("aborted"))), ac.signal)).rejects.toThrow("aborted");
    expect(n).toBe(1);
  });
  it("keeps counts unknown when the model gives none", async () => {
    const r = await askTwice(schema, async () => ({ text: '{"a":1}', inputTokens: null, outputTokens: null }));
    expect(r.inputTokens).toBeNull();
  });
});

describe("getModel", () => {
  const env = { ...process.env };
  const set = (o: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(o)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  it("picks api with a key, cli without one, and nothing on Vercel", () => {
    set({ ANTHROPIC_API_KEY: "test-key", VERCEL: undefined });
    expect(getModel()?.mode).toBe("api");
    set({ ANTHROPIC_API_KEY: undefined, VERCEL: undefined });
    expect(getModel()?.mode).toBe("cli");
    set({ ANTHROPIC_API_KEY: undefined, VERCEL: "1" });
    expect(getModel()).toBeNull();
    set({ ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY, VERCEL: env.VERCEL });
  });
});
