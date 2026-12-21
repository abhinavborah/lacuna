"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import reader from "@/assets/vermeer-reader.webp";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SelectBox } from "@/components/select-box";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTION_LABEL, ACTIONS } from "@/contract";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { formatTime, type RecordRow } from "./record-rows";

export function RecordView({ rows }: { rows: RecordRow[] }) {
  const router = useRouter();
  const [action, setAction] = useState("");
  const [claim, setClaim] = useState("");
  const [open, setOpen] = useState<RecordRow | null>(null);
  const [resetting, setResetting] = useState(false);
  const [busy, setBusy] = useState(false);
  const claims = [...new Set(rows.map((r) => r.claimId))].sort();
  const shown = rows.filter((r) => (!action || r.action === action) && (!claim || r.claimId === claim));

  async function reset() {
    setBusy(true);
    try {
      await api("/api/reset");
      toast.success("Demo data is back to its first state.");
      router.refresh();
      setResetting(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The reset failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-10 md:px-8">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-action">Action</Label>
          <SelectBox id="f-action" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABEL[a]}
              </option>
            ))}
          </SelectBox>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-claim">Claim</Label>
          <SelectBox id="f-claim" value={claim} onChange={(e) => setClaim(e.target.value)}>
            <option value="">All claims</option>
            {claims.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </SelectBox>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {shown.length} of {rows.length} decisions
        </p>
        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
          {rows.length === 0 ? (
            <span aria-disabled="true" data-tour="csv" className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none opacity-50")}>
              Download CSV
            </span>
          ) : (
            <a href="/api/record" download data-tour="csv" className={cn(buttonVariants({ variant: "outline" }))}>
              Download CSV
            </a>
          )}
          <Button variant="ghost" className="text-destructive hover:text-destructive sm:ml-4" onClick={() => setResetting(true)}>
            Reset demo data
          </Button>
        </div>
      </div>

      {rows.some((r) => r.example) && (
        <p className="text-sm text-muted-foreground">These example decisions show what the record holds. Your own decisions appear here too.</p>
      )}

      {rows.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <Image src={reader} alt="" className="w-52 rounded-lg shadow-(--shadow-sheet)" />
            </EmptyMedia>
            <EmptyTitle>No decisions yet</EmptyTitle>
            <EmptyDescription>Each decision shows here with its time and your note. A decision is an approved letter, a payment instead, a rejected row, or an item sent to counsel or fraud.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No decision matches these filters.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Claim</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Note</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="tabular-nums whitespace-nowrap">{formatTime(r.createdAt)}</TableCell>
                <TableCell>
                  <Link href={`/claims/${r.claimId}?item=${r.itemIds[0]}`} className="rounded-sm text-link underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    {r.claimId}
                  </Link>
                </TableCell>
                <TableCell className="whitespace-normal">{r.itemNames.join(", ")}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {r.letter ? (
                    <Button variant="link" className="h-auto p-0" onClick={() => setOpen(r)} aria-label={`Open the letter for ${r.claimId}`}>
                      {ACTION_LABEL[r.action]}
                    </Button>
                  ) : (
                    ACTION_LABEL[r.action]
                  )}
                </TableCell>
                <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                  {r.example && <span className="mr-2 rounded-sm border px-1.5 py-0.5 text-xs font-medium text-foreground">Example</span>}
                  {r.note || "None"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Approved letter</SheetTitle>
            <SheetDescription>
              {open?.claimId}, {open?.itemNames.join(", ")}. Recorded {open && formatTime(open.createdAt)}. This prototype sent nothing.
            </SheetDescription>
          </SheetHeader>
          <pre className="mx-4 mb-4 font-sans rounded-lg bg-sand px-3 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">{open?.letter}</pre>
        </SheetContent>
      </Sheet>

      <AlertDialog open={resetting} onOpenChange={setResetting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>This deletes every decision and every claim you added. The sample claims, their saved runs and the example decisions come back as they were. You cannot undo this.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy} onClick={reset}>
              Delete and reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
