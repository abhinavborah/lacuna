import { formatMoney, type ClaimEvent, type ClaimFile, type Entry, type Item, type LetterLink, type Tray } from "@/contract";

/** An event whose quote was found word for word in its entry. `reason` is a verified quote too, or null. */
export type VerifiedEvent = ClaimEvent & { item: string; reason: string | null; /** What the model saw, still masked. Only the link step reads it. */ sent?: { item: string; quote: string } };
export type VerifiedLink = Omit<LetterLink, "namesReason"> & { reason: string | null };
export type Group = { name: string; events: VerifiedEvent[]; links: VerifiedLink[]; unjoined?: boolean };

export const LATE_DAYS = 40;
const DAY = 86_400_000;
const days = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / DAY));
const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const VIA: Partial<Record<Entry["kind"], string>> = { call: "by phone", email: "by email", note: "in a note", letter: "in a letter" };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";

/**
 * Code sets the tray, amounts, days, flags, repeat count and whatHappened.
 * Nothing the model wrote decides a tray. It only grouped events and linked letters.
 */
export function sortItems(claim: ClaimFile, groups: Group[]): Item[] {
  const entry = new Map(claim.entries.map((e, i) => [e.id, { e, i }]));
  const used = new Set<string>();
  const items = groups.map((g) => build(g));
  const rank: Tray[] = ["needs_letter", "cannot_tell", "letter_sent", "closed"];
  return items.sort(
    (a, b) =>
      rank.indexOf(a.tray) - rank.indexOf(b.tray) ||
      Number(b.events.some((e) => e.kind === "stop")) - Number(a.events.some((e) => e.kind === "stop")) ||
      (b.days ?? -1) - (a.days ?? -1),
  );

  function build(g: Group): Item {
    const sorted = [...g.events].sort((a, b) => a.date.localeCompare(b.date) || entry.get(a.entryId)!.i - entry.get(b.entryId)!.i);
    const events: ClaimEvent[] = sorted.map(({ kind, entryId, date, quote }) => ({ kind, entryId, date, quote }));
    const of = (...k: ClaimEvent["kind"][]) => events.filter((e) => k.includes(e.kind));
    const amountOf = (e: ClaimEvent) => entry.get(e.entryId)!.e.amount;

    const request = of("request").find((e) => amountOf(e) !== undefined);
    const asked = request ? amountOf(request)! : null;
    const paidEvents = [...new Map(of("payment", "part_payment").map((e) => [e.entryId, e])).values()].filter((e) => amountOf(e) !== undefined);
    const paid = asked !== null && paidEvents.length ? paidEvents.reduce((s, e) => s + amountOf(e)!, 0) : null;
    const open = asked === null ? null : Math.max(asked - (paid ?? 0), 0);

    const stop = of("stop")[0];
    const refusal = of("refusal")[0];
    const payment = of("payment")[0];
    const withdrawal = of("withdrawal")[0];
    const short = of("part_payment").length > 0 || (payment !== undefined && paid !== null && open! > 0);
    const reasonLinks = g.links.filter((l) => l.reason !== null);
    // A refusal that comes after a payment or a withdrawal means the file disagrees with itself.
    const conflict = [payment, withdrawal].some((c) => c && refusal && c.date < refusal.date);

    let tray: Tray;
    let what: string;
    const flags: Item["flags"] = [];
    const from = (e?: ClaimEvent) => (e ? shortDate(e.date) : "");
    const last = events[events.length - 1];
    if (g.unjoined) {
      tray = "cannot_tell";
      what = `Not joined to an item, ${from(last)}`;
    } else if (conflict) {
      tray = "cannot_tell";
      flags.push("conflict");
      what = `The file disagrees, ${from(refusal)}`;
    } else if (withdrawal) {
      tray = "closed";
      what = `Withdrawn, ${from(withdrawal)}`;
    } else if (payment && !short && !stop) {
      tray = "closed";
      what = `Paid in full, ${from(payment)}`;
    } else if (stop || refusal || short || g.links.length) {
      tray = reasonLinks.length ? "letter_sent" : "needs_letter";
      const link = reasonLinks[0] ?? g.links[0];
      const via = (e: ClaimEvent) => VIA[entry.get(e.entryId)!.e.kind] ?? "in the file";
      what = link
        ? `Refused in letter ${link.letterId}${reasonLinks.length ? "" : " with no reason"}, ${shortDate(entry.get(link.entryId)!.e.date)}`
        : stop
          ? `Stopped, ${from(stop)}`
          : refusal
            ? `Refused ${via(refusal)}, ${from(refusal)}`
            : paid !== null && asked !== null
              ? `Paid ${formatMoney(paid)} of ${formatMoney(asked)}`
              : `Part paid, ${from(of("part_payment")[0] ?? payment)}`;
    } else {
      tray = "cannot_tell";
      what = `No answer after ${from(last)}`;
    }

    const first = of("request")[0] ?? stop ?? of("part_payment")[0] ?? refusal ?? events[0];
    const age = first && tray !== "closed" ? days(first.date, claim.runDate) : null;
    if (tray === "needs_letter") {
      if (age !== null && age > LATE_DAYS) flags.push("may_be_late", "ask_counsel");
      if (stop && !flags.includes("ask_counsel")) flags.push("ask_counsel");
    }

    const reasonEvent = sorted.find((e) => e.reason && (e.kind === "refusal" || e.kind === "stop" || e.kind === "part_payment"));
    const reason = reasonLinks[0]
      ? { text: reasonLinks[0].reason!, entryId: reasonLinks[0].entryId }
      : reasonEvent
        ? { text: reasonEvent.reason!, entryId: reasonEvent.entryId }
        : null;

    let id = slug(g.name);
    for (let n = 2; used.has(id); n++) id = `${slug(g.name)}-${n}`;
    used.add(id);

    return {
      id,
      name: g.name,
      tray,
      whatHappened: what,
      events,
      letterLinks: g.links.map(({ reason, ...l }) => ({ ...l, namesReason: reason !== null })),
      amountAsked: asked,
      amountPaid: paid,
      amountOpen: tray === "closed" && asked !== null ? 0 : open,
      days: age,
      flags,
      repeatCount: Math.max(new Set(of("request").map((e) => e.entryId)).size, 1),
      reason,
    };
  }
}
