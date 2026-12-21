"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { SelectBox } from "@/components/select-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import { SAMPLE, checkLines } from "./entries";

const MAX_BYTES = 2_000_000;
export function ImportForm() {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", state: "", status: "open", lossDate: "", noticeDate: "", runDate: "" });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const { count, problems } = useMemo(() => checkLines(text), [text]);
  const shown = problems;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function edit(next: string) {
    setText(next);
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) return setError("This file is too large. Use a file under 2 MB.");
    setError(null);
    edit(await file.text());
  }

  function fillSample() {
    const { lines, ...rest } = SAMPLE;
    setForm(rest);
    edit(lines);
    setError(null);
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (count === 0) return setError("Add at least one entry line.");
    if (problems.length) return setError("Fix the marked lines first.");
    setBusy(true);
    try {
      const res = await api("/api/claims", { ...form, text });
      const { claimId } = (await res.json()) as { claimId: string };
      router.push(`/claims/${claimId}`);
    } catch (err) {
      const lines = err instanceof ApiError ? (err.data as { lines?: { line: number; message: string }[] } | null)?.lines : null;
      setError([(err as Error).message, ...(lines ?? []).map((l) => `Line ${l.line}: ${l.message}`)].join("\n"));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-x-8 gap-y-6 px-4 pb-10 md:px-8 xl:grid-cols-[minmax(20rem,26rem)_1fr]">
      <p className="rounded-xl border bg-muted px-4 py-3 text-sm xl:col-span-2">Use synthetic text only. Do not paste real customer data. Hiding of names and contacts is partial, and everyone who can open this site can read what you add and decide.</p>

      <div className="grid content-start gap-5 self-start rounded-xl border bg-card p-5 sm:grid-cols-2">
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" required value={form.title} onChange={set("title")} placeholder="Pipe burst, kitchen" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="state">State (two letters)</Label>
          <Input id="state" required pattern="[A-Za-z]{2}" maxLength={2} value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))} placeholder="OH" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="status">Status in the claim system</Label>
          <SelectBox id="status" className="w-full" value={form.status} onChange={set("status")}>
            <option value="open">Open</option>
            <option value="paid">Paid</option>
            <option value="closed">Closed</option>
          </SelectBox>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="lossDate">Loss date</Label>
          <Input id="lossDate" type="date" required value={form.lossDate} onChange={set("lossDate")} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="noticeDate">Notice date</Label>
          <Input id="noticeDate" type="date" required value={form.noticeDate} onChange={set("noticeDate")} />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="runDate">Run date</Label>
          <Input id="runDate" type="date" required value={form.runDate} onChange={set("runDate")} aria-describedby="runDate-help" />
          <p id="runDate-help" className="text-xs text-muted-foreground">Days are counted up to this date.</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="file-text">Claim file, one entry per line</Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={fillSample}>Fill in a sample</Button>
            <Label htmlFor="file-pick" className="inline-flex h-7 cursor-pointer items-center rounded-lg border bg-background px-2.5 text-[0.8rem] font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
              Choose a .txt file
              <input id="file-pick" type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ""; }} />
            </Label>
          </div>
        </div>
        <p id="file-help" className="text-sm text-muted-foreground">
          Format: <code className="font-mono text-xs">YYYY-MM-DD | kind | author | text</code>. Kinds: note, call, email, letter, payment, invoice, system. Authors: adjuster, policyholder, vendor, system. You can also drop a .txt file here.
        </p>
        <Textarea
          id="file-text"
          required
          rows={14}
          value={text}
          onChange={(e) => edit(e.target.value)}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); void readFile(e.dataTransfer.files[0]); }}
          aria-describedby="file-help file-count"
          aria-invalid={shown.length > 0}
          spellCheck={false}
          className={`min-h-72 flex-1 font-mono text-[13px] leading-relaxed md:text-[13px] xl:min-h-[calc(100vh-30rem)] ${dragging ? "border-ring bg-accent" : ""}`}
          placeholder="2027-01-14 | call | adjuster | Policyholder reported the loss."
        />
        <p id="file-count" className="text-sm tabular-nums" aria-live="polite">
          {count} {count === 1 ? "line" : "lines"}
          {shown.length > 0 && <span className="text-destructive">, {shown.length} cannot be read</span>}
        </p>
        {shown.length > 0 && (
          <ul className="grid gap-1 text-sm text-destructive">
            {shown.slice(0, 10).map((p) => <li key={p.line}><span className="tabular-nums">Line {p.line}:</span> {p.message}</li>)}
            {shown.length > 10 && <li>{shown.length - 10} more lines cannot be read.</li>}
          </ul>
        )}
      </div>

      {error && <p role="alert" className="whitespace-pre-line text-sm text-destructive xl:col-start-2">{error}</p>}
      <div className="xl:col-start-2 xl:justify-self-end">
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Adding the claim" : "Add the claim"}</Button>
      </div>
    </form>
  );
}
