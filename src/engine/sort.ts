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

/** The one dollar amount in a text. Undefined when there are more, or when it is a rate such as "$60 a day". */
export function statedAmount(text: string): number | undefined {
  const all = [...text.matchAll(/\$(\d[\d,]*(?:\.\d{1,2})?)(\s*(?:(?:a|an|per|each)\b|\/))?/g)];
  return all.length === 1 && !all[0][2] ? Number(all[0][1].replaceAll(",", "")) : undefined;
}

/** A payment, or an approval. When one entry holds both an approval and a refusal of the item, the refusal decides and the approval is no yes. */
export const isYes = (e: ClaimEvent, all: ClaimEvent[]) => e.kind === "payment" || (e.kind === "approval" && !all.some((x) => x.kind === "refusal" && x.entryId === e.entryId));

/** The "no" events (refusal, stop, part payment) after the last yes, and every stop up to an approval, latest first. Events must be in date order. */
export function noTail<T extends ClaimEvent>(sorted: T[]): T[] {
  const tail: T[] = [];
  let yes = false;
  let approved = false;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const k = sorted[i].kind;
    // A payment or approval takes back a refusal or part payment before it. A payment does not take back a stop: it is often the last one for the time before it. An approval does.
    if (isYes(sorted[i], sorted)) {
      yes = true;
      if (k === "approval") approved = true;
    } else if ((k === "stop" && !approved) || (!yes && (k === "refusal" || k === "part_payment"))) tail.push(sorted[i]);
  }
  return tail;
}

/**
 * The reason spans of the "no" events (refusal, stop, part payment) after the last payment or approval, and of every stop, in date order.
 * Going back from the latest "no" entry, every entry whose "no" gives a reason adds its span. An entry that gives none is skipped: it often only repeats the "no".
 * The walk stops at an entry that takes an older reason back (takesBackReason), after that entry's own span.
 */
export function reasonSpans(sorted: VerifiedEvent[]): { text: string; entryId: string }[] {
  const tail = noTail(sorted);
  const out: { text: string; entryId: string }[] = [];
  // One entry can hold two "no" events of the item. It gives a reason when one of them does.
  for (const id of new Set(tail.map((e) => e.entryId))) {
    // tail runs from the end, so reverse to keep the order of the entry.
    const texts = [...new Set(tail.filter((e) => e.entryId === id && e.reason).map((e) => e.reason!))].reverse();
    out.unshift(...texts.map((text) => ({ text, entryId: id })));
    if (tail.some((e) => e.entryId === id && e.takesBackReason)) break;
  }
  // A span inside a longer span adds nothing.
  return out.filter((r, i) => !out.some((o, j) => j !== i && o.text.includes(r.text) && (o.text !== r.text || j < i)));
}

/**
 * Code sets the tray, amounts, days, flags, repeat count and whatHappened.
 * The model only names the kind of each event, groups the events and links the letters. Dates and amounts are checked here.
 */
export function sortItems(claim: ClaimFile, groups: Group[]): Item[] {
  const entry = new Map(claim.entries.map((e, i) => [e.id, { e, i }]));
  const used = new Set<string>();
  /** How many items ask for something in this entry. With two, one amount in the text cannot be given to either. */
  const askedIn = (id: string) => groups.filter((g) => g.events.some((e) => e.kind === "request" && e.entryId === id)).length;
  /** An adjuster also types what the policyholder asks. An amount there counts when the entry holds nothing but requests. */
  const onlyAsks = (id: string) => groups.every((g) => g.events.every((e) => e.entryId !== id || e.kind === "request"));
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
    // takesBackReason goes on only when true, so reason-check can find the take-back and other events stay as they were.
    const events: ClaimEvent[] = sorted.map(({ kind, entryId, date, quote, takesBackReason }) => ({ kind, entryId, date, quote, ...(takesBackReason ? { takesBackReason } : {}) }));
    const of = (...k: ClaimEvent["kind"][]) => events.filter((e) => k.includes(e.kind));
    const amountOf = (e: ClaimEvent) => entry.get(e.entryId)!.e.amount;

    const askedOf = (e: ClaimEvent) => {
      const from = entry.get(e.entryId)!.e;
      return from.amount ?? statedAmount(e.quote) ?? ((from.author !== "adjuster" || onlyAsks(e.entryId)) && askedIn(e.entryId) === 1 ? statedAmount(from.text) : undefined);
    };
    const request = of("request").find((e) => askedOf(e) !== undefined);
    const asked = request ? askedOf(request)! : null;
    const paidEvents = [...new Map(of("payment", "part_payment").map((e) => [e.entryId, e])).values()].filter((e) => amountOf(e) !== undefined);
    const paid = asked !== null && paidEvents.length ? paidEvents.reduce((s, e) => s + amountOf(e)!, 0) : null;
    const open = asked === null ? null : Math.max(asked - (paid ?? 0), 0);

    const stop = of("stop")[0];
    const refusal = of("refusal")[0];
    const payment = of("payment")[0];
    const withdrawal = of("withdrawal")[0];
    const short = of("part_payment").length > 0 || (payment !== undefined && paid !== null && open! > 0);
    const reasonLinks = g.links.filter((l) => l.reason !== null);
    // The latest dated decision wins. A refusal after an approval or payment, or a stop after an approval, makes the item open again ("turned").
    // A stop after a payment is the normal end of living expenses that were paid until then, so it is not turned.
    const lastYes = events.findLastIndex((e) => isYes(e, events));
    const lastNo = lastYes < 0 ? -1 : events.findLastIndex((e, i) => i > lastYes && (e.kind === "refusal" || (e.kind === "stop" && events[lastYes].kind === "approval")));
    const turned = lastNo >= 0;
    const yes = lastYes >= 0 ? events[lastYes] : undefined;
    const yesWord = yes?.kind === "payment" && entry.get(yes.entryId)!.e.kind === "payment" ? "Paid" : "Approved";
    // A refusal or a stop after a withdrawal means the file disagrees with itself.
    const conflict = Boolean(withdrawal && [refusal, stop].some((c) => c && withdrawal.date < c.date));
    // A letter that is older than the refusal cannot be the answer to it. For a turned item, that is the refusal after the yes.
    const no = turned ? events[lastNo] : (refusal ?? stop);
    const early = no !== undefined && reasonLinks.length > 0 && reasonLinks.every((l) => entry.get(l.entryId)!.e.date < no.date);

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
      what = `The file disagrees, ${from(refusal ?? stop)}`;
    } else if (withdrawal) {
      tray = "closed";
      what = `Withdrawn, ${from(withdrawal)}`;
    } else if (yes && !turned && !short && !stop) {
      const full = asked !== null && paid !== null;
      // Refused, then paid, and the file does not show that it was all paid. A person must look.
      tray = refusal && !full ? "cannot_tell" : "closed";
      what = full ? `Paid in full, ${from(yes)}` : refusal ? `Refused, then ${yesWord.toLowerCase()}, ${from(yes)}. The amounts are not stated` : `${yesWord}, ${from(yes)}`;
    } else if (early) {
      tray = "cannot_tell";
      flags.push("conflict");
      what = `Letter ${reasonLinks[0].letterId} is older than the ${no!.kind === "stop" ? "stop" : "refusal"}, ${from(no)}`;
    } else if (stop || refusal || short || g.links.length) {
      tray = reasonLinks.length ? "letter_sent" : "needs_letter";
      const link = reasonLinks[0] ?? g.links[0];
      const via = (e: ClaimEvent) => VIA[entry.get(e.entryId)!.e.kind] ?? "in the file";
      what = link
        ? `Refused in letter ${link.letterId}${reasonLinks.length ? "" : " with no reason"}, ${shortDate(entry.get(link.entryId)!.e.date)}`
        : turned
          ? `${no!.kind === "stop" ? "Stopped" : `Refused ${via(no!)}`}, ${from(no)}, after it was ${yesWord.toLowerCase()}`
          : stop
            ? `Stopped, ${from(stop)}`
            : paid !== null && asked !== null
              ? `Paid ${formatMoney(paid)} of ${formatMoney(asked)}`
              : refusal
                ? `Refused ${via(refusal)}, ${from(refusal)}`
                : `Part paid, ${from(of("part_payment")[0] ?? payment)}`;
    } else {
      tray = "cannot_tell";
      what = `No answer after ${from(last)}`;
    }

    // For a turned item the clock starts at the refusal after the yes, not at the first request.
    const first = turned ? events[lastNo] : (of("request")[0] ?? stop ?? of("part_payment")[0] ?? refusal ?? events[0]);
    const age = first && tray !== "closed" ? days(first.date, claim.runDate) : null;
    if (tray === "needs_letter") {
      if (turned) flags.push("turned");
      if (age !== null && age > LATE_DAYS) flags.push("may_be_late", "ask_counsel");
      if (stop && !flags.includes("ask_counsel")) flags.push("ask_counsel");
    }

    const spans = reasonSpans(sorted);
    const reason = reasonLinks[0]
      ? { text: reasonLinks[0].reason!, entryId: reasonLinks[0].entryId }
      : spans.length
        ? { text: spans.map((r) => r.text).join(" "), entryId: spans.at(-1)!.entryId }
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
