import { formatDate, renderLetter, type Action } from "@/contract";
import { isExample } from "@/db/examples";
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
  /** A seeded example, not a decision a person made here. */
  example: boolean;
};

/** One row per decision, newest first. */
export function buildRows(claims: ClaimRecord[]): RecordRow[] {
  return claims
    .flatMap((c) =>
      c.decisions.map((d) => {
        return {
          id: d.id,
          createdAt: d.createdAt,
          claimId: c.file.id,
          claimTitle: c.file.title,
          itemIds: d.itemIds,
          itemNames: d.itemIds.map((id) => d.seen.find((s) => s.itemId === id)?.name ?? id),
          action: d.action,
          note: d.note,
          letter: d.draft ? renderLetter(d.draft, c.file) : null,
          example: isExample(d.id),
        };
      }),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Same in every time zone, so the server and the browser print the same text. */
export const formatTime = (iso: string) => `${iso.slice(0, 16).replace("T", " ")} UTC`;

/** For the page: the date as on every other page, then the time. */
export const formatWhen = (iso: string) => `${formatDate(iso)}, ${iso.slice(11, 16)} UTC`;
