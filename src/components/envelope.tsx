import { cn } from "@/lib/utils";

/** The mark of the product. Full: a letter is in the file. Empty: a refusal has no letter. Blank: the file does not say. */
export function Envelope({ kind, className }: { kind: "full" | "empty" | "blank"; className?: string }) {
  return (
    <svg viewBox="0 0 20 14" aria-hidden className={cn("h-3.5 w-5 shrink-0", className)}>
      {kind === "full" && (
        <>
          <rect width="20" height="14" rx="2.5" className="fill-primary" />
          <path d="M3.5 4l6.5 4.6L16.5 4" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === "empty" && <path d="M1 3.6v7.4A2.2 2.2 0 0 0 3.2 13h13.6a2.2 2.2 0 0 0 2.2-2V3.6L10 9.2 1 3.6z" className="fill-amber stroke-stamp" strokeWidth="1.4" strokeLinejoin="round" />}
      {kind === "blank" && <rect x="0.7" y="0.7" width="18.6" height="12.6" rx="2.2" fill="none" className="stroke-input" strokeWidth="1.4" />}
    </svg>
  );
}
