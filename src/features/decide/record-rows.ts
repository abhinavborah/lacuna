import { renderLetter, type Action } from "@/contract";
import type { ClaimRecord } from "@/db/queries";

export type RecordRow = {
  id: string;
  createdAt: string;
  claimId: string;
  claimTitle: string;
  itemIds: string[];
  itemNames: string[];
  action: Action;
  note: string;
  /** Full text of an approved letter. */
  letter: string | null;
};

/** One row per decision, newest first. */
export function buildRows(claims: ClaimRecord[]): RecordRow[] {
  return claims
    .flatMap((c) =>
      c.decisions.map((d) => {
        const name = (id: string) => c.items.find((i) => i.id === id)?.name ?? id;
        return {
          id: d.id,
          createdAt: d.createdAt,
          claimId: c.file.id,
          claimTitle: c.file.title,
          itemIds: d.itemIds,
          itemNames: d.itemIds.map(name),
          action: d.action,
          note: d.note,
          letter: d.draft ? renderLetter(d.draft, c.file) : null,
        };
      }),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Same in every time zone, so the server and the browser print the same text. */
export const formatTime = (iso: string) => `${iso.slice(0, 16).replace("T", " ")} UTC`;
