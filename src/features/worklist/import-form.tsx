"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { FileUp, FlaskConical, Info, PenLine } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { MAX_CHARS, MAX_LINES } from "@/engine/parse";
import { TRAY_LABEL } from "@/contract";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SAMPLE, checkLines } from "./entries";

const MAX_BYTES = 2_000_000;
const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
const STATE_ITEMS = STATES.map((s) => ({ value: s, label: s }));
const STATUS_ITEMS = [
  { value: "open", label: "Open" },
  { value: "paid", label: "Paid" },
  { value: "closed", label: "Closed" },
];
const EXAMPLE = "For example:\n2027-02-04 | call | policyholder | Pipe burst in the kitchen wall.\n2027-02-06 | payment | system | Hotel paid, $1,120.";

const today = () => new Date().toLocaleDateString("en-CA");
const SAMPLE_COUNT = SAMPLE.lines.split("\n").length;

function FormatHelp() {
  return (
    <>
      <p>One entry per line, four parts split by <code className="font-mono">|</code>.</p>
      <p className="font-mono text-sm">date | kind | author | text</p>
      <p><span className="font-medium">Kind:</span> note, call, email, letter, payment, invoice, system.</p>
      <p><span className="font-medium">Author:</span> adjuster, policyholder, vendor, system.</p>
    </>
  );
}

type Tab = "paste" | "upload" | "sample";

export function ImportForm() {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", state: "", status: "open", lossDate: "", noticeDate: "", runDate: "" });
  const [text, setText] = useState("");
  const [tab, setTab] = useState<Tab>("paste");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const { count, problems, rows } = useMemo(() => checkLines(text), [text]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const runDate = form.runDate || today();

  // Same rules as before, each with a reason shown next to the button.
  const reason =
    !form.title.trim() ? "Add a title."
    : !form.state ? "Choose a state."
    : !form.lossDate || !form.noticeDate ? "Add the loss date and the notice date."
    : count === 0 ? "Add at least one entry."
    : count > MAX_LINES ? `Use at most ${MAX_LINES} lines.`
    : text.length > MAX_CHARS ? `Use at most ${MAX_CHARS.toLocaleString("en-US")} characters.`
    : problems.length ? `Fix ${problems.length} ${problems.length === 1 ? "line" : "lines"} first.`
    : null;

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) return setError("This file is too large. Use a file under 2 MB.");
    setError(null);
    setText(await file.text());
    setTab("paste");
  }

  function useSample() {
    const { lines, ...rest } = SAMPLE;
    setForm(rest);
    setText(lines);
    setError(null);
    setTab("paste");
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setTouched(true);
    if (reason) return;
    setBusy(true);
    try {
      const res = await api("/api/claims", { ...form, runDate, text });
      const { claimId } = (await res.json()) as { claimId: string };
      router.push(`/claims/${claimId}`);
    } catch (err) {
      const lines = err instanceof ApiError ? (err.data as { lines?: { line: number; message: string }[] } | null)?.lines : null;
      setError([(err as Error).message, ...(lines ?? []).map((l) => `Line ${l.line}: ${l.message}`)].join("\n"));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid w-full gap-10 px-4 pb-12 md:px-8 lg:grid-cols-[minmax(0,3fr)_minmax(22rem,2fr)]">
      <FieldGroup className="gap-8">
        <Alert>
          <Info />
          <AlertTitle>Use synthetic text only</AlertTitle>
          <AlertDescription className="max-w-prose">Do not paste real customer data. Lacuna hides only some names and contacts, and anyone who can open this site can read what you add.</AlertDescription>
        </Alert>

        <FieldSet>
          <FieldLegend>Claim details</FieldLegend>
          <div className="grid gap-4 sm:grid-cols-6">
            <Field className="sm:col-span-6" data-invalid={touched && !form.title.trim()}>
              <FieldLabel htmlFor={`${uid}-title`}>Title</FieldLabel>
              <Input id={`${uid}-title`} value={form.title} onChange={set("title")} placeholder="For example: Pipe burst, kitchen" className="placeholder:text-muted-foreground/70" aria-invalid={touched && !form.title.trim()} />
            </Field>
            <Field className="sm:col-span-3">
              <FieldLabel htmlFor={`${uid}-state`}>State</FieldLabel>
              <Select items={STATE_ITEMS} value={form.state || null} onValueChange={(v) => setForm((f) => ({ ...f, state: v ?? "" }))}>
                <SelectTrigger id={`${uid}-state`} className="w-full" aria-invalid={touched && !form.state}>
                  <SelectValue placeholder="Choose a state" />
                </SelectTrigger>
                <SelectContent>
                  {STATE_ITEMS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-3">
              <FieldLabel htmlFor={`${uid}-status`}>Status in the claim system</FieldLabel>
              <Select items={STATUS_ITEMS} value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v ?? "open" }))}>
                <SelectTrigger id={`${uid}-status`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_ITEMS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-2" data-invalid={touched && !form.lossDate}>
              <FieldLabel htmlFor={`${uid}-loss`}>Loss date</FieldLabel>
              <Input id={`${uid}-loss`} type="date" value={form.lossDate} onChange={set("lossDate")} aria-invalid={touched && !form.lossDate} />
            </Field>
            <Field className="sm:col-span-2" data-invalid={touched && !form.noticeDate}>
              <FieldLabel htmlFor={`${uid}-notice`}>Notice date</FieldLabel>
              <Input id={`${uid}-notice`} type="date" value={form.noticeDate} onChange={set("noticeDate")} aria-invalid={touched && !form.noticeDate} />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor={`${uid}-run`}>Count days up to</FieldLabel>
              <Input id={`${uid}-run`} type="date" value={runDate} onChange={set("runDate")} aria-describedby={`${uid}-run-help`} />
            </Field>
            <FieldDescription id={`${uid}-run-help`} className="sm:col-span-6">
              Lacuna counts days up to this date. It is today unless you change it.
            </FieldDescription>
          </div>
        </FieldSet>

        <FieldSet>
          <div className="flex items-center justify-between gap-2">
            <FieldLegend className="mb-0">Claim file</FieldLegend>
            <Popover>
              <PopoverTrigger render={<Button type="button" variant="ghost" size="sm" className="lg:hidden" />}>
                <Info data-icon="inline-start" />
                Format
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 gap-2 text-sm">
                <FormatHelp />
              </PopoverContent>
            </Popover>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="paste" className="sm:px-3"><PenLine /> Paste</TabsTrigger>
              <TabsTrigger value="upload" className="sm:px-3"><FileUp /> Upload a .txt file</TabsTrigger>
              <TabsTrigger value="sample" data-tour="sample" className="sm:px-3"><FlaskConical /> Use a sample</TabsTrigger>
            </TabsList>

            <TabsContent value="paste" className="grid gap-2">
              <Textarea
                id={`${uid}-text`}
                aria-label="Claim file, one entry per line"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void readFile(e.dataTransfer.files[0]); }}
                aria-describedby={`${uid}-count`}
                aria-invalid={problems.length > 0}
                spellCheck={false}
                rows={8}
                className={cn("max-h-[28rem] min-h-44 overflow-y-auto font-mono text-[13px] leading-relaxed [field-sizing:content] placeholder:text-muted-foreground/70 md:text-[13px]", dragging && "border-ring bg-accent")}
                placeholder={EXAMPLE}
              />
              <p id={`${uid}-count`} className="flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground tabular-nums" aria-live="polite">
                <span className={cn(count > MAX_LINES && "text-destructive")}>{count} of {MAX_LINES} lines{problems.length > 0 && `, ${problems.length} cannot be read`}</span>
                <span>You can also drop a .txt file here.</span>
              </p>
              {problems.length > 0 && (
                <FieldError className="lg:hidden">
                  <ul className="grid gap-1">
                    {problems.slice(0, 10).map((p) => <li key={p.line}><span className="tabular-nums">Line {p.line}:</span> {p.message}</li>)}
                    {problems.length > 10 && <li>{problems.length - 10} more lines cannot be read.</li>}
                  </ul>
                </FieldError>
              )}
            </TabsContent>

            <TabsContent value="upload">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void readFile(e.dataTransfer.files[0]); }}
                className={cn("flex min-h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50", dragging && "border-ring bg-accent")}
              >
                <FileUp aria-hidden className="size-6 text-muted-foreground" />
                <span className="font-medium">{dragging ? "Drop the file to read it" : "Choose a .txt file, or drop it here"}</span>
                <span className="text-muted-foreground">Plain text, under 2 MB. The text moves to the Paste tab so you can check it.</span>
              </button>
              <input ref={fileRef} type="file" accept=".txt,text/plain" className="sr-only" tabIndex={-1} aria-label="Choose a .txt file" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ""; }} />
            </TabsContent>

            <TabsContent value="sample" className="grid gap-3">
              <p className="text-muted-foreground">A synthetic claim: a kitchen pipe burst with {SAMPLE_COUNT} entries. It also fills in the claim details.</p>
              <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed">{SAMPLE.lines.split("\n").slice(0, 3).join("\n")}{"\n..."}</pre>
              <div><Button type="button" variant="outline" onClick={useSample}>Use this sample</Button></div>
            </TabsContent>
          </Tabs>
        </FieldSet>

        {error && <FieldError className="whitespace-pre-line">{error}</FieldError>}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p id={`${uid}-why`} className="text-sm text-muted-foreground" aria-live="polite">
            {reason ?? "Adding the claim does not read it. The claim page opens next."}
          </p>
          <Button type="submit" size="lg" data-tour="add-claim" disabled={busy || !!reason} aria-describedby={`${uid}-why`} className="sm:min-w-40">
            {busy ? <><Spinner data-icon="inline-start" /> Adding the claim</> : "Add the claim"}
          </Button>
        </div>
      </FieldGroup>

      <aside aria-label="Format, preview and next steps" className="flex flex-col gap-4">
        <section className="hidden flex-col gap-2 rounded-xl border bg-card p-4 text-sm lg:flex">
          <h2 className="font-medium">Format</h2>
          <FormatHelp />
        </section>
        <section data-tour="preview" className="flex min-h-0 flex-col rounded-xl border bg-card lg:flex-1">
          <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
            <h2 className="text-sm font-medium">Preview</h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {count - problems.length} {count - problems.length === 1 ? "entry" : "entries"} read{problems.length > 0 && <span className="text-destructive">, {problems.length} {problems.length === 1 ? "line" : "lines"} to fix</span>}
            </p>
          </div>
          {rows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">Each entry shows here as you type, with any line that cannot be read.</p>
          ) : (
            <div className="relative lg:min-h-48 lg:flex-1">
            <ol className="max-h-96 min-h-0 divide-y overflow-y-auto lg:absolute lg:inset-0 lg:max-h-none">
              {rows.slice(0, MAX_LINES).map((r) => (
                <li key={r.line} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 px-4 py-2.5 text-xs">
                  <span className="text-muted-foreground tabular-nums">{r.line}</span>
                  {r.problem ? (
                    <span className="text-destructive">{r.problem}</span>
                  ) : (
                    <span className="min-w-0">
                      <span className="text-muted-foreground tabular-nums">{r.date}, {r.kind}, {r.author}</span>
                      <span className="line-clamp-2 font-serif text-sm leading-snug">{r.text}</span>
                    </span>
                  )}
                </li>
              ))}
            </ol>
            </div>
          )}
        </section>
        <section className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-4 text-sm">
          <h2 className="font-medium">After you add the claim</h2>
          <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-muted-foreground">
            <li>The claim opens on its own page. Nothing is read yet.</li>
            <li>Press Read this claim. The model finds each request, each answer and each letter, and shows how they join.</li>
            <li>A refusal with no letter goes on the worklist, under {TRAY_LABEL.needs_letter}.</li>
          </ol>
        </section>
      </aside>
    </form>
  );
}
