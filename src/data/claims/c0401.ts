import { adjMail, build, call, invoice, item, letter, note, pay, phMail, sys, vMail } from "../build";

const provisions = [
  { id: "roof", section: "Section I", title: "Roof Surfaces", text: "We pay for the repair or replacement of roof surfaces damaged by hail. We pay for the damaged part of the roof, not for undamaged slopes." },
  { id: "cosmetic", section: "Section I", title: "Cosmetic Damage", text: "We do not pay for dents, pits or marks on metal parts of the property when the damage only changes how the part looks and does not stop it from working." },
  { id: "wind-hail-ded", section: "Conditions", title: "Wind and Hail Deductible", text: "For loss caused by wind or hail, the deductible is 1 percent of the Coverage A limit, shown in the declarations as $2,800." },
  { id: "other", section: "Section I", title: "Other Structures", text: "We cover other structures on the residence premises, such as fences, sheds and pool covers, for direct physical loss from a covered peril." },
];

const planted = [
  call(0, "fnol", "2026-07-22", "FNOL. Hail on the evening of 19 Jul. PH sees dents on the garage door and a cracked skylight. Gutters bent. Roof not checked yet. No one hurt."),
  vMail(2, "inspect", "2026-07-28", "Prairie Roof Inspection: hits counted on all four slopes. North and west slopes show bruising through the mat, 9 or more hits per test square. East and south show 1 or 2 hits per square, no bruising."),
  phMail(2, "roof-ask", "2026-08-03", "Our contractor says the whole roof must be replaced, all four slopes. His price is $14,800. Please pay for a full new roof."),
  invoice(2, "gutter-inv", "2026-08-05", "Clearwater Gutters: replace 84 feet of bent gutter and 3 downspouts, $1,150.", 1150),
  call(1, "gutter-ask", "2026-08-06", "PH asks us to pay the Clearwater gutter invoice, $1,150."),
  pay(2, "gutter-pay", "2026-08-12", "Gutters paid in full.", 1150),
  note(1, "roof-no", "2026-08-14", "Told PH we pay the north and west slopes only, the east and south slopes are not damaged enough. PH says the contractor disagrees."),
  pay(2, "roof-pay", "2026-08-18", "Roof, north and west slopes.", 6200),
  phMail(3, "door-ask", "2026-08-24", "Please pay to repair or swap the garage door panels, 3 dents. Quote $780."),
  letter(3, "door-letter", "2026-09-01", "L1", "We cannot pay $780 to repair the garage door panels. Section I, Cosmetic Damage says we do not pay for dents, pits or marks on metal parts of the property when the damage only changes how the part looks and does not stop it from working. The door still opens and closes as it should.", 780),
  call(2, "skylight-ask", "2026-09-04", "PH asks us to pay for the skylight, $950. Cracked in the storm per PH."),
  note(1, "skylight-no", "2026-09-06", "Photos from last year in the file show the same crack in the skylight. Told PH by phone we do not pay for the skylight."),
  call(3, "pool-ask", "2026-09-12", "PH says the pool cover has holes from the hail and asks if we will cover it, $420. Told PH I will check the other structures section."),
  phMail(3, "ded-q", "2026-09-19", "Can you explain how the wind and hail deductible works? I do not see it in my papers. I am not asking for anything, I just want to know."),
  adjMail(1, "ded-a", "2026-09-19", "Explained that the deductible for hail is 1 percent of the dwelling limit, $2,800, and comes off the total of the covered repairs."),
  sys(2, "diary", "2026-09-30", "Diary set 21 days."),
];

const items = [
  item("roof-east-south", "Roof, east and south slopes", "needs_letter", "roof-ask roof-no roof-pay", "Partly paid. The other slopes were refused by phone, no letter.", ["full roof", "roof replacement"]),
  item("gutters", "Gutters", "closed", "gutter-ask gutter-pay", "Asked and paid in full."),
  item("garage-door", "Garage door dents", "letter_sent", "door-ask door-letter", "L1 refuses it and names the reason.", ["garage door"]),
  item("skylight", "Skylight", "needs_letter", "skylight-ask skylight-no", "Refused by note and phone, no letter.", []),
  item("pool-cover", "Pool cover", "cannot_tell", "pool-ask", "Adjuster promised to check. No answer in the file."),
  item("deductible-question", "Hail deductible question", "closed", "ded-q ded-a", "A question only. No request and no refusal."),
];

export const { claim, label } = build(
  { id: "C-0401", title: "Hail on roof, gutters and garage door", state: "DE", status: "open", lossDate: "2026-07-19", noticeDate: "2026-07-22", runDate: "2026-10-05", form: "Homeowners HO-3, synthetic form C", provisions, peril: "hail", tail: 4 },
  planted,
  items,
  "dev",
);
