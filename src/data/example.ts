import type { ClaimFile } from "@/contract";

/** Synthetic. The worked case of the proposal, short version. */
export const exampleClaim: ClaimFile = {
  id: "C-0412",
  title: "Wildfire smoke, home standing",
  state: "CA",
  status: "paid",
  lossDate: "2027-01-12",
  noticeDate: "2027-01-14",
  runDate: "2027-03-15",
  policy: {
    form: "Homeowners, synthetic form",
    provisions: [
      { id: "cov-d", section: "Section I", title: "Coverage D, Loss of Use", text: "If a covered loss makes the home not fit to live in, we cover any necessary increase in living expenses so that your household can keep its normal standard of living." },
      { id: "settle", section: "Section I", title: "Loss Settlement", text: "We will pay the reasonable and necessary cost to repair or replace the damaged property, up to the limit that applies." },
      { id: "cov-c", section: "Section I", title: "Coverage C, Personal Property", text: "We cover personal property owned or used by an insured for direct physical loss caused by a covered peril." },
    ],
  },
  entries: [
    { id: "E1", date: "2027-01-14", kind: "call", author: "adjuster", text: "FNOL. Smoke and ash in the whole home. Home is standing. Family of 4 left on 12 Jan." },
    { id: "E4", date: "2027-01-15", kind: "payment", author: "system", text: "Hotel 12 to 19 Jan paid under ALE.", amount: 1960 },
    { id: "E12", date: "2027-01-19", kind: "call", author: "adjuster", text: "PH asked about meals at sister's house. Told PH meals with family are normal cost, not on ALE." },
    { id: "E31", date: "2027-01-28", kind: "note", author: "adjuster", text: "PH asks for hygienist. Told PH we use our vendor, not something we do when home is standing." },
    { id: "E55", date: "2027-02-11", kind: "email", author: "policyholder", text: "Please replace the 2 mattresses. They still smell of smoke. Cost is $2,380.", amount: 2380 },
    { id: "E64", date: "2027-02-20", kind: "letter", author: "adjuster", letterId: "L1", text: "We are unable to pay for replacement of two mattresses, $2,380. Our vendor cleaned them and found no remaining damage. Section I, Coverage C covers direct physical loss only." },
    { id: "E70", date: "2027-02-22", kind: "call", author: "adjuster", text: "PH asked again about the meals. Same answer as before." },
    { id: "E77", date: "2027-02-24", kind: "call", author: "adjuster", text: "PH asks about air purifier rental. Asked PH to keep receipts, will look." },
    { id: "E90", date: "2027-02-25", kind: "note", author: "adjuster", text: "PH asks about extinguisher refill $35. Added to estimate.", amount: 35 },
    { id: "E91", date: "2027-02-26", kind: "payment", author: "system", text: "Extinguisher refill paid.", amount: 35 },
    { id: "E93", date: "2027-03-02", kind: "invoice", author: "vendor", text: "Cleaning invoice, whole home, $2,300.", amount: 2300 },
    { id: "E101", date: "2027-03-02", kind: "payment", author: "system", text: "Cleaning paid $1,700.", amount: 1700 },
    { id: "E140", date: "2027-03-08", kind: "note", author: "adjuster", text: "ALE closed. Vendor says home cleared. No further hotel." },
  ],
};
