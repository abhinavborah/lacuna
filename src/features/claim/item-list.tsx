"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import seal from "@/assets/seal.webp";
import { TRAY_LABEL, approvedHere, type Item } from "@/contract";
import { cn } from "@/lib/utils";
import { groupItems } from "./map-model";

type Props = { items: Item[]; selectedId: string | null; onSelect: (itemId: string) => void };

/** One line per item. The heading says the state once, so the rows do not repeat it. */
export function ItemList({ items, selectedId, onSelect }: Props) {
  const groups = groupItems(items);
  return (
    <div className="flex flex-col gap-1">
      {!groups.some((g) => g.tray === "needs_letter") && <p className="px-3 py-2 text-sm text-muted-foreground">No item needs a letter.</p>}
      {groups.map((g) => (
        <Group key={g.tray} label={TRAY_LABEL[g.tray]} count={g.items.length} startOpen={g.tray === "needs_letter"} holdsSelected={g.items.some((i) => i.id === selectedId)}>
          {g.items.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                data-item={i.id}
                aria-current={i.id === selectedId ? "true" : undefined}
                onClick={() => onSelect(i.id)}
                className={cn("flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", i.id === selectedId && "bg-secondary font-semibold hover:bg-secondary")}
              >
                <span className="min-w-0 truncate">{i.name}</span>
                {approvedHere(i) ? (
                  <Image src={seal} alt="Approved" unoptimized className="size-5 shrink-0 self-center" />
                ) : (
                  i.days !== null && <span className="shrink-0 text-sm font-normal text-muted-foreground tabular-nums">{i.days} days</span>
                )}
              </button>
            </li>
          ))}
        </Group>
      ))}
    </div>
  );
}

function Group({ label, count, startOpen, holdsSelected, children }: { label: string; count: number; startOpen: boolean; holdsSelected: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <details open={open || holdsSelected} onToggle={(e) => setOpen(e.currentTarget.open)} className="group">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {label} <span className="font-normal tabular-nums">{count}</span>
        <ChevronRight aria-hidden className="ml-auto size-4 transition-transform duration-200 group-open:rotate-90" />
      </summary>
      <ul>{children}</ul>
    </details>
  );
}
