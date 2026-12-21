import { adjMail, build, call, invoice, item, letter, note, pay, phCall, phMail, sys } from "../build";

const provisions = [
  { id: "theft", section: "Section I", title: "Theft", text: "We cover personal property that is stolen from the residence. We pay the cost to replace it, less a deduction for age and wear." },
  { id: "business", section: "Section I", title: "Business Property", text: "Our limit for property used for business is $500 on the residence premises." },
  { id: "money", section: "Section I", title: "Money", text: "Our limit for money, bank notes and coins is $200." },
  { id: "burglar", section: "Section I", title: "Damage by Burglars", text: "We pay for damage to the dwelling caused by burglars, including a forced door, a broken window or a damaged lock." },
  { id: "ale", section: "Section I", title: "Loss of Use", text: "If a covered loss makes the home not fit to live in, we pay the extra cost of living elsewhere. We do not pay for a stay that is only for comfort or fear." },
];

const planted = [
  call(0, "fnol", "2026-09-13", "FNOL. Home entered through the front door while PH was away over the weekend. Taken: laptop, TV, speakers, cash from a drawer, a passport. Police report filed, number in the file."),
  invoice(1, "door-inv", "2026-09-16", "Granite Locksmith: new front door frame and deadbolt after forced entry, $1,180.", 1180),
  call(0, "door-ask", "2026-09-17", "PH asks us to pay the Granite Locksmith invoice for the door and lock, $1,180."),
  pay(1, "door-pay", "2026-09-19", "Front door frame and deadbolt paid in full.", 1180),
  phMail(1, "hotel-ask", "2026-09-20", "I do not feel safe sleeping here. Please pay for a hotel for a week."),
  call(0, "hotel-no", "2026-09-21", "Told PH the home is locked and fit to live in again. A stay out of fear is not covered. PH said OK."),
  phMail(1, "laptop-ask", "2026-09-24", "The laptop was my work machine, $1,900 new. Please pay the full price."),
  note(1, "laptop-no", "2026-09-28", "PH works from home for a firm and the laptop is used for that. Business property has a $500 limit. Told PH we pay $500 only."),
  pay(0, "laptop-pay", "2026-09-29", "Business property, laptop, paid to the limit.", 500),
  phMail(1, "cash-ask", "2026-10-02", "There was $800 in cash in the kitchen drawer. Please add it."),
  call(0, "cash-no", "2026-10-05", "Policy pays $200 for cash. Told PH $600 of the $800 is over the limit. Paying the $200."),
  pay(0, "cash-pay", "2026-10-05", "Cash, to the policy limit.", 200),
  phMail(1, "window-ask", "2026-10-08", "The side window was also broken to get in. The glazier wants $390 for a new pane."),
  call(0, "window-no", "2026-10-09", "Told PH the window pane was cracked before the break-in, it is wear and not part of the theft. Not paying."),
  phMail(1, "speaker-ask", "2026-10-12", "Please add my 2 speakers, $420."),
  phMail(0, "speaker-withdraw", "2026-10-14", "Sorry, the speakers were in my car, not in the house. Please remove them from the claim."),
  call(1, "patrol-ask", "2026-10-16", "PH asks us to pay for a night security patrol for 2 weeks, $600."),
  call(0, "patrol-no", "2026-10-19", "Told PH a patrol is not something we do. PH understood."),
  call(1, "alarm-ask", "2026-10-22", "PH asks us to pay the alarm monitoring contract for 6 months, $330, because the old alarm did not go off."),
  letter(1, "alarm-letter", "2026-10-30", "L1", "We cannot pay $330 for alarm monitoring. Section I, Theft says we cover personal property that is stolen from the residence. The alarm contract is a service. It is not personal property that was stolen.", 330),
  call(1, "tv-ask", "2026-11-02", "PH asks us to pay for the stolen TV, 65 inch, bought 2 years ago, $1,300. Asked PH for the serial number."),
  phMail(1, "tv-docs", "2026-11-03", "I looked through my files and cannot find the serial number. I have the store receipt. I attached it."),
  phCall(1, "passport-q", "2026-11-09", "PH asks only if the police report number is needed for the passport office. Told PH yes, it is on the file. PH asked nothing else."),
  call(1, "passport-ask", "2026-11-12", "PH asks if we will pay the passport replacement fee, $165, and says the post office will look at it."),
  adjMail(0, "passport-fwd", "2026-11-12", "I will check if the fee is part of the loss and write back."),
  call(1, "storage-ask", "2026-11-17", "PH asks us to pay for a new safe, $740, to keep valuables. PH says the other one was too small."),
  note(1, "storage-no", "2026-11-19", "A new safe is an upgrade and not a replacement of anything stolen. Told PH we do not pay for it."),
  sys(1, "diary", "2026-11-24", "Diary set 21 days."),
];

const items = [
  item("front-door", "Front door and deadbolt", "closed", "door-ask door-pay", "Asked and paid in full."),
  item("hotel", "Hotel for a week", "needs_letter", "hotel-ask hotel-no", "Refused by phone, no letter."),
  item("laptop-above-limit", "Work laptop above the $500 limit", "needs_letter", "laptop-ask laptop-no laptop-pay", "Paid to the limit. The rest was refused by note, no letter.", ["laptop"]),
  item("cash-above-limit", "Cash above the $200 limit", "needs_letter", "cash-ask cash-no cash-pay", "Paid to the limit. The rest was refused by phone, no letter.", ["cash"]),
  item("side-window", "Side window pane", "needs_letter", "window-ask window-no", "Refused by phone, no letter.", ["window"]),
  item("speakers", "Speakers", "closed", "speaker-ask speaker-withdraw", "Withdrawn by the customer."),
  item("night-patrol", "Night security patrol", "needs_letter", "patrol-ask patrol-no", "Soft no by phone, no letter."),
  item("alarm-monitoring", "Alarm monitoring", "letter_sent", "alarm-ask alarm-letter", "L1 refuses it and names the reason."),
  item("tv", "Stolen TV", "cannot_tell", "tv-ask tv-docs", "Serial number asked for, receipt sent. No later decision."),
  item("passport-question", "Police report for the passport", "closed", "passport-q", "A question only. No request and no refusal."),
  item("passport-fee", "Passport replacement fee", "cannot_tell", "passport-ask passport-fwd", "Adjuster said they would write back. No answer in the file."),
  item("new-safe", "New safe", "needs_letter", "storage-ask storage-no", "Refused by note, no letter."),
];

export const { claim, label } = build(
  { id: "C-0541", title: "Break-in while away, electronics and cash", state: "CA", status: "open", lossDate: "2026-09-12", noticeDate: "2026-09-13", runDate: "2026-12-10", form: "Homeowners HO-3, synthetic form H", provisions, peril: "theft", tail: 6 },
  planted,
  items,
  "heldout",
);
