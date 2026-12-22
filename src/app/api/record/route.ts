import { ACTION_LABEL } from "@/contract";
import { listClaims } from "@/db/queries";
import { toCsv } from "@/features/decide/csv";
import { buildRows, formatTime } from "@/features/decide/record-rows";

export async function GET() {
  const rows = buildRows(await listClaims());
  const csv = toCsv([
    ["Time", "Claim", "Items", "Action", "Note", "Letter"],
    ...rows.map((r) => [formatTime(r.createdAt), r.claimId, r.itemNames.join("; "), ACTION_LABEL[r.action], r.example ? `Example: ${r.note}` : r.note, r.letter ?? ""]),
  ]);
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="noletter-record.csv"' } });
}
