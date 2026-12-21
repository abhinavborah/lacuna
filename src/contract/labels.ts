import type { Action, Item, Tray } from "./types";

/** Every screen uses these words. Do not write other names for the same thing. */
export const TRAY_LABEL: Record<Tray, string> = {
  needs_letter: "Needs a letter",
  cannot_tell: "Cannot tell",
  letter_sent: "Has a letter",
  closed: "Closed without refusal",
  counsel: "With counsel",
  fraud: "With fraud team",
  rejected: "Rejected",
  error: "Error",
};
export const ACTION_LABEL: Record<Action, string> = {
  approve_letter: "Approve letter",
  pay_instead: "Pay instead",
  correct_claim: "Correct claim",
  reject_row: "Reject row",
  send_to_counsel: "Send to counsel",
  send_to_fraud: "Send to fraud team",
  not_now: "Not now",
};
export const FLAG_LABEL: Record<Item["flags"][number], string> = {
  may_be_late: "May be late",
  ask_counsel: "Ask counsel",
  conflict: "Conflict",
  turned: "Decision changed",
};
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" });
export const formatMoney = (n: number | null) => (n === null ? "Not stated" : money.format(n));
export const formatDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
