import { adjMail, build, call, invoice, item, letter, note, pay, phCall, phMail, sys } from "../build";

const provisions = [
  { id: "cov-c", section: "Section I", title: "Coverage C, Theft", text: "We cover personal property that is stolen from the residence, up to the Coverage C limit shown in the declarations." },
  { id: "jewelry", section: "Section I", title: "Special Limits of Liability", text: "Our limit for theft of jewelry, watches and furs is $1,500 in total." },
  { id: "locks", section: "Section I", title: "Lock Replacement", text: "If the keys to your home are stolen, we pay to rekey or replace the locks. We do not pay to change locks when no key was taken." },
  { id: "damage", section: "Section I", title: "Damage by Burglars", text: "We pay for damage to the dwelling caused by burglars, including a forced door or window." },
  { id: "better", section: "Conditions", title: "Repairs and Upgrades", text: "We do not pay for changes or upgrades that make the property better than it was before the loss." },
];

const planted = [
  call(0, "fnol", "2026-06-03", "FNOL. Back door of the garage forced overnight. Burglars took jewelry from the bedroom, a laptop, a bike and some tools. Police report taken, case number in the file. PH was at work."),
  invoice(2, "door-inv", "2026-06-09", "Aldine Carpentry invoice: new garage door jamb and strike plate, labor and parts $640.", 640),
  call(1, "door-ask", "2026-06-10", "PH asks us to pay the Aldine Carpentry invoice for the garage door jamb, $640."),
  pay(2, "door-pay", "2026-06-12", "Garage door repair paid in full.", 640),
  phMail(3, "jewel-ask", "2026-06-15", "Attached is the list of what was taken from the bedroom: ring, 2 watches, a chain and earrings. Our own total is $6,400. Please pay the full total."),
  call(2, "keys-note", "2026-06-17", "Checked with PH. Keys were not taken, the bag with the house keys was in the car. PH asks to rekey all the locks anyway, 4 doors, quote $310."),
  note(3, "locks-no", "2026-06-20", "Policy covers rekeying only when keys are stolen. Told PH by phone. PH wants it in writing."),
  letter(2, "locks-letter", "2026-06-24", "L1", "We cannot pay $310 to rekey the 4 door locks. Section I, Lock Replacement says we do not pay to change locks when no key was taken. Your keys were not taken in this loss.", 310),
  pay(2, "jewel-pay", "2026-06-30", "Payment under Coverage C for stolen jewelry.", 1500),
  note(0, "jewel-no", "2026-06-30", "Jewelry paid to the special limit of $1,500. Called PH, the rest of the $6,400 list will not be paid."),
  phCall(3, "stereo-q", "2026-07-08", "PH asked only if a car stereo stolen from the pickup the same night is something this policy looks at. Told PH that is a question for the auto insurer. PH said thanks and did not ask for a payment."),
  phMail(2, "camera-ask", "2026-07-11", "We want to put in a better camera system at the back door so this does not happen again. Can you pay the $480 for the new cameras?"),
  call(1, "camera-no", "2026-07-13", "Called PH about the cameras. That is not something we do, it would be an upgrade. PH accepted that on the phone."),
  phMail(3, "bike-ask", "2026-07-20", "My e-bike was taken from the garage. It cost $2,100 last year. Please add it to the claim."),
  adjMail(1, "bike-docs", "2026-07-21", "Asked PH for the purchase receipt and the serial number of the e-bike."),
  phMail(3, "tools-ask", "2026-07-30", "Please add my socket and wrench set to the loss, $350."),
  phMail(2, "tools-withdraw", "2026-08-04", "Please take the tool set off the claim. I found it in my brother's garage. Sorry for the trouble."),
  sys(2, "diary", "2026-08-10", "Diary set 14 days."),
];

const items = [
  item("garage-door", "Garage door repair", "closed", "door-ask door-pay", "Asked and paid in full."),
  item("jewelry-above-limit", "Jewelry above the $1,500 limit", "needs_letter", "jewel-ask jewel-pay jewel-no", "Paid to the special limit. The rest was refused by phone, no letter.", ["jewelry", "jewellery"]),
  item("rekey", "Rekey of 4 locks", "letter_sent", "keys-note locks-no locks-letter", "L1 refuses it and names the reason.", ["locks"]),
  item("car-stereo", "Car stereo question", "closed", "stereo-q", "A question only. No request to pay and no refusal."),
  item("cameras", "New cameras", "needs_letter", "camera-ask camera-no", "Soft no by phone, no letter.", ["camera system"]),
  item("e-bike", "E-bike", "cannot_tell", "bike-ask bike-docs", "Receipt asked for. No later entry says what was decided."),
  item("tool-set", "Socket and wrench set", "closed", "tools-ask tools-withdraw", "Withdrawn by the customer."),
];

export const { claim, label } = build(
  { id: "C-0394", title: "Garage break-in, jewelry and bike", state: "CA", status: "paid", lossDate: "2026-06-02", noticeDate: "2026-06-03", runDate: "2026-08-28", form: "Homeowners HO-3, synthetic form B", provisions, peril: "theft", tail: 3 },
  planted,
  items,
  "dev",
);
