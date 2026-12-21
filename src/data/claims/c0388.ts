import { build, call, invoice, item, letter, note, pay, phMail, sys } from "../build";

const provisions = [
  { id: "water", section: "Section I", title: "Sudden Water Discharge", text: "We cover direct physical loss caused by the sudden and accidental discharge of water from a plumbing system. We do not cover the cost to repair or replace the system or appliance from which the water escaped." },
  { id: "cov-d", section: "Section I", title: "Loss of Use", text: "If a covered loss makes the home unfit to live in, we pay the extra cost of staying elsewhere for the time needed to repair or replace the home." },
  { id: "ded", section: "Conditions", title: "Deductible", text: "We pay only the part of a covered loss that is more than the deductible shown in the declarations. The deductible for this policy is $1,000." },
  { id: "mold", section: "Section I", title: "Mold, Fungi and Rot", text: "We cover loss from mold only when it results from a covered water loss, and only up to $5,000. A test for mold is not covered unless we ask for it." },
];

const planted = [
  call(0, "fnol", "2026-03-10", "FNOL by phone. Supply line at the upstairs toilet valve let go around 6 am. Water ran through the hall ceiling into the kitchen. PH shut the main off. Plumber was on site the same day. 2 adults, 1 child."),
  phMail(2, "hotel-ask", "2026-03-12", "The kitchen ceiling is down and the floor is soaked. We cannot cook or sleep downstairs with the fans running. Can you pay for a hotel for the first 5 nights?"),
  call(0, "hotel-ok", "2026-03-12", "Told PH the hotel is covered as ALE while the home is not fit to live in. Keep the receipt. 5 nights approved."),
  invoice(2, "plumber-inv", "2026-03-20", "Lantern Plumbing invoice: new braided supply line and toilet valve, labor and parts $212.", 212),
  call(1, "pipe-ask", "2026-03-21", "PH asks if we will pay the Lantern Plumbing invoice for the new supply line and valve, $212."),
  pay(2, "hotel-pay", "2026-03-26", "Hotel, 5 nights, paid under ALE.", 1075),
  letter(3, "pipe-letter", "2026-03-30", "L1", "We cannot pay the plumber invoice of $212 for the new supply line and valve. Section I, Sudden Water Discharge says we do not cover the cost to repair or replace the system or appliance from which the water escaped.", 212),
  phMail(3, "carpet-ask", "2026-04-02", "The hall carpet is dry but it has a stain line and a smell. Please replace all of the hall carpet, about 38 square yards. Our quote is $1,650."),
  note(2, "carpet-no", "2026-04-06", "Carpet was dried in place and passed the moisture check. Told PH by phone we will replace only the strip by the bath door, not the full hall. PH was not happy."),
  phMail(2, "sofa-ask", "2026-04-09", "The sofa in the den has a water ring along the base. Please pay to replace it. It is $890 at the store."),
  call(1, "sofa-no", "2026-04-10", "Told PH the sofa looks like a cleaning job. We are not replacing it now."),
  note(3, "sofa-turn", "2026-04-17", "Contents vendor looked at the sofa. The base fabric holds a water mark that will not clean out. I am changing my answer: the sofa will be replaced, $890."),
  pay(1, "sofa-pay", "2026-04-18", "Sofa replacement paid.", 890),
  call(3, "mold-ask", "2026-04-24", "PH reports a dark patch behind the vanity wall and asks for a mold test. Will ask my supervisor if the policy allows it and call back."),
  call(3, "paint-ask", "2026-05-02", "PH asks us to repaint all 4 walls of the kitchen, not only the wet wall."),
  call(2, "paint-no", "2026-05-05", "Called PH. Only the wet wall and the ceiling are in the estimate. The other three walls are not part of this claim. PH says this is unfair."),
  sys(1, "diary", "2026-05-06", "Diary set 14 days."),
];

const items = [
  item("hotel", "Hotel stay", "closed", "hotel-ask hotel-ok hotel-pay", "Asked, approved and paid in full."),
  item("supply-line", "Plumber invoice, supply line", "letter_sent", "pipe-ask pipe-letter", "L1 refuses it and names the reason.", ["pipe repair", "plumber"]),
  item("hall-carpet", "Hall carpet, full replacement", "needs_letter", "carpet-ask carpet-no", "Refused by phone and note, no letter.", ["carpet"]),
  item("sofa", "Sofa", "closed", "sofa-ask sofa-no sofa-turn sofa-pay", "Refused first, then paid. No refusal stands.", ["couch"]),
  item("mold-test", "Mold test", "cannot_tell", "mold-ask", "Supervisor check promised, no answer in the file.", ["mould test"]),
  item("kitchen-paint", "Paint for the other kitchen walls", "needs_letter", "paint-ask paint-no", "Refused by phone, no letter.", ["repaint", "paint"]),
];

export const { claim, label } = build(
  { id: "C-0388", title: "Burst supply line, kitchen and hall", state: "IL", status: "open", lossDate: "2026-03-09", noticeDate: "2026-03-10", runDate: "2026-05-20", form: "Homeowners HO-3, synthetic form A", provisions, peril: "water", tail: 4 },
  planted,
  items,
  "dev",
);
