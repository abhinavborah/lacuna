import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Answer = { id: string; when: string; kind: string; quote: string; item: string; sent: string | null; days: number | null };

/** The product in one look: each "no" in the file, and whether a letter went out. */
export function AnswerWindow({ claim, answers, open }: { claim: { id: string; title: string; entries: number }; answers: Answer[]; open: number }) {
  return (
    <div className="rounded-2xl bg-white/15 p-2 shadow-2xl ring-1 ring-white/25 md:p-2.5">
      <div className="overflow-hidden rounded-xl bg-card text-foreground">
        <p className="flex flex-wrap justify-between gap-x-4 border-b px-4 py-3 text-sm md:px-6"><span className="font-semibold">{claim.title}</span><span className="text-muted-foreground">Synthetic claim, {claim.entries} entries read</span></p>
        <table className="block w-full md:table">
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr className="border-b bg-muted text-left text-sm text-muted-foreground">
              <th scope="col" className="px-6 py-2.5 font-medium">The adjuster said no</th>
              <th scope="col" className="px-6 py-2.5 font-medium">Did a letter go out?</th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {answers.map((a, i) => (
              <tr key={a.id} className="block border-b px-4 py-3.5 md:table-row md:p-0" style={{ "--i": i } as React.CSSProperties}>
                <td className="block md:table-cell md:px-6 md:py-3.5">
                  <span className="block text-xs text-muted-foreground tabular-nums">{a.when}, {a.kind}</span>
                  <q className={cn("mt-0.5 box-decoration-clone rounded-sm px-0.5 font-serif text-lg leading-snug md:text-xl", !a.sent && "ink-row")}>{a.quote}</q>
                </td>
                <td className="mt-2 block md:mt-0 md:table-cell md:w-[17rem] md:border-l md:px-6 md:py-3.5">
                  <span className="answer-row flex items-center gap-3">
                    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-full", a.sent ? "bg-mint text-mint-ink" : "bg-amber text-amber-ink")}>{a.sent ? <Check className="size-4" /> : <X className="size-4" />}</span>
                    <span className="leading-tight">
                      <span className="block font-semibold">{a.item}</span>
                      <span className={cn("text-sm", a.sent ? "text-mint-ink" : "text-amber-ink")}>{a.sent ? `Yes, on ${a.sent}` : `No letter in ${a.days} days`}</span>
                    </span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Link href={`/claims/${claim.id}`} className="group/open flex items-center justify-between gap-4 px-4 py-3.5 text-[15px] font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:px-6">
          <span>{open} refusals in this claim have no letter</span>
          <span className="flex shrink-0 items-center gap-2">Open it <ArrowRight aria-hidden className="size-4 transition-transform duration-200 ease-out group-hover/open:translate-x-1" /></span>
        </Link>
      </div>
    </div>
  );
}
