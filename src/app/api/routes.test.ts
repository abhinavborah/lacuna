import { afterEach, describe, expect, it, vi } from "vitest";
import { RunEventSchema, type RunEvent } from "@/contract";
import { getClaim, resetDemo } from "@/db/queries";
import { fakeModel } from "@/engine/fake-model";
import type { ModelClient } from "@/engine/model";
import { POST as claimsPOST } from "./claims/route";
import { POST as draftPOST } from "./draft/route";
import { POST as runPOST } from "./run/route";

let model: ModelClient | null = null;
vi.mock("@/engine/model", async (orig) => ({ ...(await orig<typeof import("@/engine/model")>()), getModel: () => model }));

const post = (url: string, body: unknown, headers: Record<string, string> = {}, signal?: AbortSignal) =>
  new Request(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
const lines = async (res: Response) => (await res.text()).trim().split("\n").map((l) => RunEventSchema.parse(JSON.parse(l)));

afterEach(() => {
  model = null;
  delete process.env.ACCESS_CODE;
  vi.useRealTimers();
});

describe("POST /api/run", () => {
  it("replays the newest saved run in 6 seconds with no model and no access code", async () => {
    process.env.ACCESS_CODE = "secret";
    const saved = (await getClaim("C-0412"))!.run!;
    vi.useFakeTimers();
    const res = await runPOST(post("/api/run", { claimId: "C-0412", mode: "replay" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/x-ndjson");
    let done = false;
    const p = lines(res).then((l) => ((done = true), l));
    await vi.advanceTimersByTimeAsync(5900);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    const events: RunEvent[] = await p;
    expect(events[0]).toMatchObject({ type: "start", replay: true });
    expect(events.filter((e) => e.type === "step" && e.status === "done")).toHaveLength(7);
    expect(events.filter((e) => e.type === "found")).toHaveLength(saved.items.flatMap((i) => i.events).length);
    expect(events.at(-1)).toMatchObject({ type: "finish", result: { claimId: "C-0412", id: saved.id } });
  });

  it("answers 404 for an unknown claim and 400 for a bad body", async () => {
    expect((await runPOST(post("/api/run", { claimId: "X-1", mode: "replay" }))).status).toBe(404);
    expect((await runPOST(post("/api/run", { claimId: "C-0412", mode: "fast" }))).status).toBe(400);
  });

  it("asks for the access code before a live run", async () => {
    process.env.ACCESS_CODE = "secret";
    expect((await runPOST(post("/api/run", { claimId: "C-0412", mode: "live" }))).status).toBe(401);
  });

  it("answers 503 with a message when no model is available", async () => {
    const res = await runPOST(post("/api/run", { claimId: "C-0412", mode: "live" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("not available");
  });

  it("runs live, saves the run, then sends finish", async () => {
    const f = fakeModel({ events: (ids) => (ids.includes("E12") ? [{ kind: "request", entryId: "E12", quote: "PH asked about meals at sister's house.", item: "Meals" }] : []) });
    model = f.client;
    const events = await lines(await runPOST(post("/api/run", { claimId: "C-0412", mode: "live" })));
    expect(events[0]).toMatchObject({ type: "start", replay: false });
    const finish = events.at(-1)!;
    expect(finish.type).toBe("finish");
    const saved = (await getClaim("C-0412"))!.run!;
    expect(saved).toMatchObject({ mode: "cli", model: "fake", id: finish.type === "finish" ? finish.result.id : "" });
    expect(saved.items.map((i) => i.id)).toEqual(["meals"]);
    await resetDemo();
  }, 30_000);

  it("does not save a failed run", async () => {
    const before = (await getClaim("C-0412"))!.run!.id;
    model = { mode: "cli", model: "fake", generate: () => Promise.reject(new Error("boom")) };
    const events = await lines(await runPOST(post("/api/run", { claimId: "C-0412", mode: "live" })));
    expect(events.some((e) => e.type === "error")).toBe(true);
    expect((await getClaim("C-0412"))!.run!.id).toBe(before);
  });

  it("stops the model call when the client goes away", async () => {
    let seen: AbortSignal | undefined;
    model = { mode: "cli", model: "fake", generate: (_p, _s, signal) => ((seen = signal), new Promise((_r, reject) => signal?.addEventListener("abort", () => reject(signal.reason)))) };
    const res = await runPOST(post("/api/run", { claimId: "C-0412", mode: "live" }));
    const reader = res.body!.getReader();
    await reader.read();
    await vi.waitFor(() => expect(seen).toBeDefined());
    await reader.cancel();
    await vi.waitFor(() => expect(seen!.aborted).toBe(true));
  });
});

describe("POST /api/draft", () => {
  it("returns a draft from rules when no model is available", async () => {
    const res = await draftPOST(post("/api/draft", { claimId: "C-0412", itemIds: ["meals", "cleaning"] }));
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d.sections.map((s: { itemId: string; reason: string; provisionId: string | null }) => [s.itemId, s.reason !== "", s.provisionId])).toEqual([["meals", true, null], ["cleaning", false, null]]);
    expect(d.reviewNotice).toContain("California Department of Insurance");
  });
  it("needs the access code, a known claim and known items", async () => {
    process.env.ACCESS_CODE = "secret";
    expect((await draftPOST(post("/api/draft", { claimId: "C-0412", itemIds: ["meals"] }))).status).toBe(401);
    delete process.env.ACCESS_CODE;
    expect((await draftPOST(post("/api/draft", { claimId: "X-1", itemIds: ["meals"] }))).status).toBe(404);
    expect((await draftPOST(post("/api/draft", { claimId: "C-0412", itemIds: ["nope"] }))).status).toBe(422);
    expect((await draftPOST(post("/api/draft", { claimId: "C-0412", itemIds: [] }))).status).toBe(400);
  });
});

describe("POST /api/claims", () => {
  const body = { title: "Test claim", state: "ca", status: "open", lossDate: "2027-01-12", noticeDate: "2027-01-14", runDate: "2027-03-15", text: "2027-01-14 | call | adjuster | First call.\n2027-02-01 | invoice | vendor | Invoice $500." };
  it("stores the claim and returns its id", async () => {
    const res = await claimsPOST(post("/api/claims", body));
    expect(res.status).toBe(200);
    const { claimId } = await res.json();
    expect(claimId).toMatch(/^I-[A-Z0-9]{6}$/);
    const rec = await getClaim(claimId);
    expect(rec).toMatchObject({ source: "import", run: null });
    expect(rec!.file).toMatchObject({ state: "CA", title: "Test claim" });
    expect(rec!.file.policy.provisions).toHaveLength(3);
    expect(rec!.file.entries.map((e) => [e.id, e.amount])).toEqual([["E1", undefined], ["E2", 500]]);
    await resetDemo();
  });
  it("answers 422 with the bad lines", async () => {
    const res = await claimsPOST(post("/api/claims", { ...body, text: "2027-01-14 | call | adjuster | ok\nbad line\n2027-13-01 | call | adjuster | x" }));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: "2 lines have a problem.", lines: [{ line: 2 }, { line: 3 }] });
  });
  it("answers 422 for a bad field and needs the access code", async () => {
    const bad = await claimsPOST(post("/api/claims", { ...body, state: "California" }));
    expect(bad.status).toBe(422);
    expect((await bad.json()).lines).toEqual([]);
    process.env.ACCESS_CODE = "secret";
    expect((await claimsPOST(post("/api/claims", body))).status).toBe(401);
    expect((await claimsPOST(post("/api/claims", body, { "x-access-code": "secret" }))).status).toBe(200);
    await resetDemo();
  });
});
