import { onHost } from "@/lib/host";
import "server-only";
import { spawn } from "node:child_process";
import { anthropic } from "@ai-sdk/anthropic";
import { generateText, Output } from "ai";
import { z } from "zod";

export const MODEL_NAME = "claude-sonnet-5-5";
const CLI_TIMEOUT_MS = 240_000;

export type ModelResult<T> = { value: T; inputTokens: number | null; outputTokens: number | null };

/** One method: a prompt and a zod schema go in, a parsed value and token counts come out. */
export type ModelClient = {
  mode: "api" | "cli";
  model: string;
  generate<T>(prompt: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<ModelResult<T>>;
};

/** Pulls one JSON value out of a model answer, also when the answer has fences or a sentence around it. */
export function extractJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a < 0 || b <= a) throw new Error("The answer has no JSON");
    return JSON.parse(t.slice(a, b + 1));
  }
}

const n = (v: unknown) => (typeof v === "number" ? v : 0);

/** Runs `ask` and validates the answer. One more try on bad JSON or a schema miss. Tokens of both tries are added. */
export async function askTwice<T>(
  schema: z.ZodType<T>,
  ask: (retryNote: string) => Promise<{ text: string; inputTokens: number | null; outputTokens: number | null }>,
  signal?: AbortSignal,
): Promise<ModelResult<T>> {
  let inT: number | null = null;
  let outT: number | null = null;
  let note = "";
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await ask(note);
      if (r.inputTokens !== null) inT = (inT ?? 0) + r.inputTokens;
      if (r.outputTokens !== null) outT = (outT ?? 0) + r.outputTokens;
      return { value: schema.parse(extractJson(r.text)), inputTokens: inT, outputTokens: outT };
    } catch (e) {
      if (signal?.aborted) throw e;
      if (attempt === 1) {
        // The detail can hold server paths or provider text, so it stays in the server log.
        console.error("Model call failed twice:", e);
        throw new Error("The model gave no usable answer after two tries. The server log has the detail.");
      }
      note = "\n\nYour last answer was not valid JSON for the schema. Reply with only the JSON object.";
    }
  }
}

function runCli(prompt: string, signal?: AbortSignal): Promise<{ text: string; inputTokens: number | null; outputTokens: number | null }> {
  return new Promise((resolve, reject) => {
    const sig = AbortSignal.any([AbortSignal.timeout(CLI_TIMEOUT_MS), ...(signal ? [signal] : [])]);
    // No shell: the prompt goes to stdin and never reaches a command line.
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY;
    const child = spawn("claude", ["-p", "--safe-mode", "--tools", "", "--model", MODEL_NAME, "--output-format", "json", "--no-session-persistence"], {
      stdio: ["pipe", "pipe", "pipe"],
      signal: sig,
      env,
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => reject(sig.aborted && signal?.aborted ? e : new Error(`The claude command failed: ${e.message}`)));
    child.on("close", (code) => {
      try {
        const o = JSON.parse(out) as { is_error?: boolean; result?: unknown; usage?: Record<string, unknown> };
        if (code !== 0 || o.is_error || typeof o.result !== "string") throw new Error(String(o.result ?? `exit ${code}`));
        const u = o.usage;
        resolve({
          text: o.result,
          inputTokens: u ? n(u.input_tokens) + n(u.cache_creation_input_tokens) + n(u.cache_read_input_tokens) : null,
          outputTokens: u ? n(u.output_tokens) : null,
        });
      } catch (e) {
        reject(new Error(`The claude command failed: ${(err || (e instanceof Error ? e.message : "")).slice(0, 300)}`));
      }
    });
    child.stdin.on("error", () => {});
    child.stdin.end(prompt);
  });
}

const withSchema = (prompt: string, schema: z.ZodType) =>
  `${prompt}\n\nReply with only one JSON object that matches this JSON schema. No other text.\n${JSON.stringify(z.toJSONSchema(schema))}`;

const cliClient: ModelClient = {
  mode: "cli",
  model: MODEL_NAME,
  generate: (prompt, schema, signal) => askTwice(schema, (note) => runCli(withSchema(prompt, schema) + note, signal), signal),
};

const apiClient: ModelClient = {
  mode: "api",
  model: MODEL_NAME,
  generate: (prompt, schema, signal) =>
    askTwice(
      schema,
      async (note) => {
        // Output.object validates too. A miss throws here and the second try runs from askTwice's catch.
        const r = await generateText({ model: anthropic(MODEL_NAME), output: Output.object({ schema }), prompt: prompt + note, abortSignal: signal });
        return { text: JSON.stringify(r.output), inputTokens: r.usage.inputTokens ?? null, outputTokens: r.usage.outputTokens ?? null };
      },
      signal,
    ),
};

/** api when a key is set, cli on a local machine (never on a host), otherwise null (live runs are not available). */
export function getModel(): ModelClient | null {
  if (process.env.ANTHROPIC_API_KEY) return apiClient;
  return onHost() ? null : cliClient;
}
