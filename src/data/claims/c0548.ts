import { adjMail, build, call, invoice, item, letter, note, pay, phCall, phMail } from "../build";

const provisions = [
  { id: "freeze", section: "Section I", title: "Freezing of Plumbing", text: "We cover loss caused by the freezing of a plumbing system when you kept the home heated or drained the system and shut off the water supply." },
  { id: "system", section: "Section I", title: "The Failed Part", text: "We pay for the water damage. We do not pay the cost to repair or replace the pipe, fitting or appliance that froze or failed." },
  { id: "ale", section: "Section I", title: "Loss of Use", text: "If a covered loss makes the home not fit to live in, we pay the extra cost of living elsewhere for the time needed to repair the home." },
  { id: "match", section: "Section I", title: "Matching", text: "We pay to repair the damaged part of a surface. We do not pay to repaint or replace parts of the home that the water did not touch." },
];

const planted = [
  call(0, "fnol", "2027-02-21", "FNOL. A pipe in the basement ceiling froze and split on 19 Feb. Water ran into the basement rooms for about 5 hours. PH was away. Power company confirms heat was on."),
  phMail(1, "hotel-ask", "2027-02-22", "The basement is flooded and the furnace is off. Can you pay for 3 nights at a hotel?"),
  call(1, "hotel-ok", "2027-02-22", "Told PH hotel for 3 nights approved under Loss of Use. Keep the receipt."),
  pay(1, "hotel-pay", "2027-02-28", "Hotel, 3 nights, paid.", 540),
  invoice(1, "pipe-inv", "2027-03-02", "Bayview Plumbing: cut out split pipe, new copper run and 2 fittings, $460.", 460),
  call(1, "pipe-ask", "2027-03-03", "PH asks us to pay the plumbing invoice for the new pipe run, $460."),
  letter(1, "pipe-letter", "2027-03-09", "L1", "We cannot pay $460 for the new pipe run. Section I, The Failed Part says we do not pay the cost to repair or replace the pipe, fitting or appliance that froze or failed. We will pay for the water damage.", 460),
  phMail(2, "carpet-ask", "2027-03-12", "The carpet in the basement den is ruined. Please replace it, $2,040."),
  call(1, "carpet-no", "2027-03-14", "Told PH carpet was dried and may be saved. Not replacing it now."),
  phCall(2, "boxes-ask", "2027-03-18", "PH says 6 boxes of old books and photos stood on the floor and got wet. Asks if we pay $900 for them."),
  phMail(1, "boxes-withdraw", "2027-03-20", "I looked at the boxes again. The books dried and the photos are fine. Please drop the boxes from the claim."),
  call(2, "carpet-turn", "2027-03-25", "The dryer vendor says the carpet pad will not dry and the carpet has black spots. Carpet in the den will be replaced. Told PH."),
  pay(1, "carpet-pay", "2027-03-26", "Basement den carpet paid.", 2040),
  phMail(1, "paint-ask", "2027-03-28", "Please pay to paint the whole basement, all 4 rooms, and the stair walls. $3,100."),
  phMail(0, "baseboard-ask", "2027-03-28", "Please also add the baseboards in the 4 rooms, $480, and a new door for the laundry room, $350. The old door swelled."),
  letter(2, "trim-letter", "2027-04-06", "L2", "We cannot pay $3,100 to paint all the basement rooms or $480 for the baseboards. Section I, Matching says we do not pay to repaint or replace parts of the home that the water did not touch. The water reached only the den and the hall.", 3580),
  pay(1, "door-pay", "2027-04-09", "Laundry room door paid.", 350),
  phMail(1, "meter-q", "2027-04-12", "I am only asking, will my water bill be higher this month from the flood? I do not ask for anything."),
  adjMail(1, "meter-a", "2027-04-12", "I cannot say. The water company sets the bill. No request is on file for this."),
  call(1, "dehum-ask", "2027-04-15", "PH asks us to pay the dehumidifier PH bought, $280, to keep the basement dry."),
  note(0, "dehum-wait", "2027-04-15", "Will check with the supervisor if a purchase can be paid and call PH."),
  note(1, "dehum-turn", "2027-04-20", "Supervisor agreed the dehumidifier was needed to dry the basement. Paying."),
  pay(1, "dehum-pay", "2027-04-21", "Dehumidifier paid.", 280),
  note(1, "close", "2027-04-28", "All items answered or paid. File closed."),
];

const items = [
  item("hotel", "Hotel stay", "closed", "hotel-ask hotel-ok hotel-pay", "Asked, approved and paid."),
  item("pipe-run", "New pipe run", "letter_sent", "pipe-ask pipe-letter", "L1 refuses it and names the reason.", ["plumber"]),
  item("den-carpet", "Basement den carpet", "closed", "carpet-ask carpet-no carpet-turn carpet-pay", "Refused first, then paid.", ["carpet"]),
  item("book-boxes", "Boxes of books and photos", "closed", "boxes-ask boxes-withdraw", "Withdrawn by the customer."),
  item("basement-paint", "Paint for all the basement", "letter_sent", "paint-ask trim-letter", "L2 refuses it and names the reason. L2 decides two of three requests.", ["paint"]),
  item("baseboards", "Baseboards", "letter_sent", "baseboard-ask trim-letter", "L2 refuses it and names the reason.", ["trim"]),
  item("laundry-door", "Laundry room door", "closed", "baseboard-ask door-pay", "Not in L2. Paid."),
  item("water-bill-question", "Water bill question", "closed", "meter-q meter-a", "A question only. No request and no refusal."),
  item("dehumidifier", "Dehumidifier", "closed", "dehum-ask dehum-wait dehum-turn dehum-pay", "Pending first, then paid."),
];

export const { claim, label } = build(
  { id: "C-0548", title: "Frozen pipe, basement flooded", state: "DE", status: "closed", lossDate: "2027-02-19", noticeDate: "2027-02-21", runDate: "2027-05-05", form: "Homeowners HO-3, synthetic form J", provisions, peril: "water", tail: 3 },
  planted,
  items,
  "heldout",
);
