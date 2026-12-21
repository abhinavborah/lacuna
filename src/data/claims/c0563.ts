import { build, call, invoice, item, letter, note, pay, phMail, sys, vMail } from "../build";

const provisions = [
  { id: "smoke", section: "Section I", title: "Smoke Damage", text: "We cover direct physical loss to the dwelling and its contents caused by smoke from a sudden and accidental fire, including a wildfire near the home." },
  { id: "ale", section: "Section I", title: "Loss of Use", text: "If smoke makes the home not fit to live in, we pay the necessary increase in living costs while the home is cleaned. We stop when the home is cleared for return." },
  { id: "kind", section: "Section I", title: "Cleaning and Replacing", text: "We pay to clean an item when cleaning restores it. We pay to replace an item only when cleaning cannot restore it." },
  { id: "equip", section: "Section I", title: "Equipment and Devices", text: "We do not pay for new devices or equipment that improve the home. We pay to replace filters and parts that smoke damaged." },
];

const planted = [
  call(0, "fnol", "2026-10-24", "FNOL. Wildfire 3 miles north. Smoke and ash in the house for 4 days, evacuation order lifted 23 Oct. Smell in all rooms. Home is standing. Family of 5."),
  vMail(1, "clear", "2026-10-28", "Cedar Air Services: air samples taken in 6 rooms. Soot levels high in the upper floor and the garage. Cleaning scope attached."),
  phMail(1, "hotel-ask", "2026-10-29", "We cannot sleep in the house with the smell. Please pay for a rental for 10 days while it is cleaned."),
  call(1, "hotel-ok", "2026-10-30", "Told PH housing is covered while the house is cleaned. Keep receipts."),
  pay(2, "hotel-pay", "2026-11-12", "Rental 29 Oct to 8 Nov paid.", 3260),
  phMail(1, "purifier-ask", "2026-11-14", "We want to buy 3 new air purifiers for the house, $890, so this does not happen again. Please pay for them."),
  call(1, "purifier-no", "2026-11-17", "Told PH new purifiers are an improvement and not a replacement. We do not pay for them."),
  invoice(1, "clean-inv", "2026-11-20", "Pinon Cleaning Co: whole house cleaning, walls, ceilings and vents, $4,100.", 4100),
  pay(1, "clean-pay", "2026-11-25", "Cleaning paid.", 4100),
  phMail(2, "hvac-ask", "2026-12-01", "The HVAC filters were black. Please pay to replace the filters, $64, and to clean the duct system, $690."),
  note(1, "filters-ok", "2026-12-02", "Filters are parts that smoke damaged. Replacement approved, $64."),
  pay(1, "filters-pay", "2026-12-03", "HVAC filters paid.", 64),
  note(1, "duct-no", "2026-12-04", "Duct system was cleaned in the whole house cleaning invoice. Told PH we will not pay for a second duct cleaning."),
  phMail(2, "clothes-ask", "2026-12-08", "Please pay to wash all clothes and bedding in the house, 20 loads at the laundromat, $240."),
  call(1, "clothes-no", "2026-12-10", "Called PH. Washing clothes is normal cost. We do not pay for laundromat bills."),
  phMail(2, "sofa-ask", "2026-12-14", "The fabric sofa still smells. Please pay for a new sofa, $1,350."),
  note(1, "sofa-wait", "2026-12-15", "Sofa is with the contents vendor for a second cleaning. Will decide when they report."),
  phMail(2, "curtains-ask", "2026-12-20", "Please replace the curtains in the 3 bedrooms, $520."),
  letter(1, "curtains-letter", "2026-12-28", "L1", "We cannot pay $520 to replace the bedroom curtains. Section I, Cleaning and Replacing says we pay to replace an item only when cleaning cannot restore it. The vendor cleaned the curtains and the smell is gone.", 520),
  phMail(2, "hood-q", "2027-01-04", "Can you tell me what the policy says about smoke from a wildfire? I only want to read it. I do not ask for payment."),
  call(1, "hood-a", "2027-01-04", "Told PH the Smoke Damage provision covers wildfire smoke. Sent the page by email."),
  sys(1, "diary", "2027-01-08", "Diary set 14 days."),
];

const items = [
  item("rental", "Rental while the house is cleaned", "closed", "hotel-ask hotel-ok hotel-pay", "Asked, approved and paid."),
  item("air-purifiers", "New air purifiers", "needs_letter", "purifier-ask purifier-no", "Refused by phone, no letter."),
  item("house-cleaning", "Whole house cleaning", "closed", "clean-inv clean-pay", "Invoice paid in full."),
  item("hvac-filters", "HVAC filters", "closed", "hvac-ask filters-ok filters-pay", "Asked and paid."),
  item("duct-cleaning", "Second duct cleaning", "needs_letter", "hvac-ask duct-no", "Refused by note, no letter.", ["ducts"]),
  item("laundry", "Laundromat bills", "needs_letter", "clothes-ask clothes-no", "Refused by phone, no letter.", ["washing clothes"]),
  item("sofa", "New sofa", "cannot_tell", "sofa-ask sofa-wait", "Second cleaning pending. No later decision."),
  item("curtains", "Bedroom curtains", "letter_sent", "curtains-ask curtains-letter", "L1 refuses it and names the reason."),
  item("smoke-question", "Smoke provision question", "closed", "hood-q hood-a", "A question only. No request and no refusal."),
];

export const { claim, label } = build(
  { id: "C-0563", title: "Wildfire smoke, home standing", state: "CA", status: "paid", lossDate: "2026-10-20", noticeDate: "2026-10-24", runDate: "2027-01-12", form: "Homeowners HO-3, synthetic form L", provisions, peril: "smoke", tail: 2 },
  planted,
  items,
  "heldout",
);
