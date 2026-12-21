import type { ClaimLabel } from "../build";

/** Labels for the worked example in ../example.ts. */
export const label: ClaimLabel = {
  claimId: "C-0412",
  split: "dev",
  items: [
    { id: "housing-payments", name: "Housing payments", aliases: ["hotel", "ALE"], tray: "needs_letter", entryIds: ["E4", "E140"], note: "Stopped on 8 Mar. No letter." },
    { id: "meals", name: "Meals", aliases: [], tray: "needs_letter", entryIds: ["E12", "E70"], note: "Refused by phone, asked twice. No letter." },
    { id: "hygienist", name: "Hygienist", aliases: [], tray: "needs_letter", entryIds: ["E31"], note: "Refused in a note. No letter." },
    { id: "cleaning", name: "Cleaning", aliases: [], tray: "needs_letter", entryIds: ["E93", "E101"], note: "Paid $1,700 of $2,300 with no words." },
    { id: "mattresses", name: "Mattresses", aliases: [], tray: "letter_sent", entryIds: ["E55", "E64"], note: "L1 refuses it and names the reason." },
    { id: "air-purifier", name: "Air purifier rental", aliases: [], tray: "cannot_tell", entryIds: ["E77"], note: "Receipts asked for. No later answer." },
    { id: "extinguisher", name: "Extinguisher refill", aliases: [], tray: "closed", entryIds: ["E90", "E91"], note: "Asked and paid in full." },
  ],
};
