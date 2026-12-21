import { build, call, invoice, item, letter, note, pay, phCall, phMail, sys, vMail } from "../build";

const provisions = [
  { id: "hail", section: "Section I", title: "Coverage A, Hail", text: "We cover direct physical loss to the dwelling caused by hail. We pay to repair or replace the damaged part with material of like kind and quality." },
  { id: "other", section: "Section I", title: "Other Structures", text: "We cover structures set apart from the dwelling, such as a detached garage or a shed. A carport that is attached to the dwelling is part of the dwelling." },
  { id: "wear", section: "Exclusions", title: "Wear and Tear", text: "We do not pay for wear, tear, rust, rot or damage that was there before the loss." },
  { id: "glass", section: "Section I", title: "Glass", text: "We pay to replace window glass that the hail broke or cracked. We do not pay for fogged or cloudy glass caused by a failed seal." },
  { id: "ded", section: "Conditions", title: "Wind and Hail Deductible", text: "The deductible for hail is $2,500. We pay only the part of the loss that is more than the deductible." },
];

const planted = [
  call(0, "fnol", "2027-06-19", "FNOL. Hail, 18 Jun, golf ball size. Roof, skylight, windows and the car are hit. Water in the garage from the roof. PH home, no injuries."),
  vMail(1, "inspect", "2027-06-23", "Meridian Siding: roof is composition shingle, 7 years, bruised on all slopes. 2 windows with cracked panes on the west side. Attic fan housing dented and rusted."),
  phMail(1, "roof-ask", "2027-06-25", "Please replace the roof, the contractor says all slopes are bruised."),
  call(1, "roof-ok", "2027-06-27", "Told PH the roof is a full replacement. Approved. Deductible comes off."),
  invoice(1, "glass-inv", "2027-06-30", "Willow Glass Repair: 2 cracked panes, west windows, $540.", 540),
  call(1, "glass-ask", "2027-07-01", "PH asks us to pay the Willow Glass Repair invoice, $540."),
  pay(1, "glass-pay", "2027-07-06", "West window panes paid.", 540),
  phMail(2, "carport-ask", "2027-07-09", "The aluminum carport on the east side has dents and a bent post. Please pay to replace it, $4,700."),
  note(1, "carport-no", "2027-07-13", "The carport has a rust line at the base of the posts and old patches. The dents are minor. Told PH by phone we are not paying for the carport."),
  phMail(1, "fan-ask", "2027-07-15", "The attic fan housing is dented and does not spin well. Please pay $390 for a new fan."),
  call(1, "fan-no", "2027-07-19", "Told PH the fan is rusted through at the base, that is wear and not hail. Not paying."),
  phMail(2, "lights-ask", "2027-07-22", "The solar path lights along the walk are cracked. There are 8 lights at about $40 each. Please add them."),
  call(1, "lights-no", "2027-07-25", "Told PH small yard lights are not something we do on a roof claim."),
  phMail(2, "dome-ask", "2027-07-29", "The acrylic dome on the skylight is crazed all over. Please replace it, $720."),
  letter(1, "dome-letter", "2027-08-06", "L1", "We cannot pay $720 for the skylight dome. Section I, Wear and Tear says we do not pay for wear, tear, rust, rot or damage that was there before the loss. The photos show crazing from age on the south side of the dome.", 720),
  phMail(2, "cap-ask", "2027-08-10", "The chimney cap has a dent. Please add it, $260."),
  phMail(1, "cap-withdraw", "2027-08-12", "The mason says the cap is fine and it will not leak. Please remove it from the claim."),
  phMail(2, "bird-ask", "2027-08-17", "The stone birdbath and the garden statue are chipped. Please pay $350 for both."),
  call(1, "bird-no", "2027-08-19", "Told PH stone garden pieces are not covered for hail. PH agreed to think it over."),
  phCall(2, "date-q", "2027-08-24", "PH asks only if the loss date on the claim is right. Told PH yes, 18 Jun. PH asked for nothing else."),
  call(1, "heater-ask", "2027-08-30", "PH says the cover of the pool heater is cracked and asks us to look at it. Told PH I will talk to the vendor."),
  call(1, "gate-ask", "2027-09-06", "PH asks about the side gate, bent by hail, $410. Told PH I will look at the photos."),
  note(1, "gate-fwd", "2027-09-07", "Gate photos sent to the desk."),
  call(1, "gutter-ask", "2027-09-12", "PH asks us to pay for the gutter guards on the back, $620. They are dented."),
  note(1, "gutter-no", "2027-09-14", "Gutter guards are cosmetic dents only and are still in place. Told PH we are not paying."),
  sys(1, "diary", "2027-09-20", "Diary set 14 days."),
];

const items = [
  item("roof", "Roof", "closed", "roof-ask roof-ok", "Asked and approved. A full payment is not needed to close it."),
  item("west-windows", "West window panes", "closed", "glass-ask glass-pay", "Asked and paid in full."),
  item("carport", "Carport", "needs_letter", "carport-ask carport-no", "Refused by note, no letter."),
  item("attic-fan", "Attic fan", "needs_letter", "fan-ask fan-no", "Refused by phone, no letter."),
  item("path-lights", "Solar path lights", "needs_letter", "lights-ask lights-no", "Soft no by phone, no letter."),
  item("skylight-dome", "Skylight dome", "letter_sent", "dome-ask dome-letter", "L1 refuses it and names the reason.", ["skylight"]),
  item("chimney-cap", "Chimney cap", "closed", "cap-ask cap-withdraw", "Withdrawn by the customer."),
  item("garden-pieces", "Birdbath and statue", "needs_letter", "bird-ask bird-no", "Refused by phone, no letter.", ["birdbath"]),
  item("loss-date-question", "Loss date question", "closed", "date-q", "A question only. No request and no refusal."),
  item("pool-heater-cover", "Pool heater cover", "cannot_tell", "heater-ask", "Adjuster said they would talk to the vendor. No answer in the file."),
  item("side-gate", "Side gate", "cannot_tell", "gate-ask gate-fwd", "Photos sent to the desk. No decision in the file."),
  item("gutter-guards", "Gutter guards", "needs_letter", "gutter-ask gutter-no", "Refused by note, no letter."),
];

export const { claim, label } = build(
  { id: "C-0556", title: "Hail on roof, skylight and carport", state: "CA", status: "open", lossDate: "2027-06-18", noticeDate: "2027-06-19", runDate: "2027-09-30", form: "Homeowners HO-3, synthetic form K", provisions, peril: "hail", tail: 3 },
  planted,
  items,
  "heldout",
);
