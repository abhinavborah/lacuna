import { RunEventSchema, type RunEvent } from "@/contract";

/** Reads NDJSON from /api/run. A line may arrive in several chunks. Every line is checked with RunEventSchema. */
export async function readRunStream(reader: ReadableStreamDefaultReader<Uint8Array>, onEvent: (e: RunEvent) => void) {
  const decoder = new TextDecoder();
  let buffer = "";
  const emit = (line: string) => {
    if (!line.trim()) return;
    let json: unknown;
    try {
      json = JSON.parse(line);
    } catch {
      throw new Error("The run sent a line that is not JSON.");
    }
    const parsed = RunEventSchema.safeParse(json);
    if (!parsed.success) throw new Error("The run sent an event that this page cannot read.");
    onEvent(parsed.data);
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(emit);
  }
  emit(buffer + decoder.decode());
}
