import Image from "next/image";
import Link from "next/link";
import seal from "@/assets/seal.webp";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A full-page message for a missing page or an error, in the app's own type. */
export function StatusPage({ code, lead, word, children, action }: { code: string; lead: string; word: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <main id="main" data-status-page className="grid min-h-svh place-items-center bg-background px-6 py-16">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <Image src={seal} alt="" width={72} height={72} priority />
        <p className="text-sm tracking-[0.14em] text-muted-foreground uppercase">{code}</p>
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
          {lead} <em className="text-amber-ink">{word}</em>
        </h1>
        <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{children}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {action}
          <Link href="/worklist" className={cn(buttonVariants())}>Go to the worklist</Link>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>Home</Link>
        </div>
      </div>
    </main>
  );
}
