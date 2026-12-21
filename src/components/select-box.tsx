"use client";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A native select in the style of the app. `submit` sends its form on each change. */
export function SelectBox({ submit, className, ...props }: React.ComponentProps<"select"> & { submit?: boolean }) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <select
        {...props}
        onChange={submit ? (e) => e.currentTarget.form?.requestSubmit() : props.onChange}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm shadow-xs outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-2 right-2.5 size-4 text-muted-foreground" />
    </span>
  );
}
