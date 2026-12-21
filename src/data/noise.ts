import type { Entry } from "@/contract";

export type Peril = "smoke" | "water" | "wind" | "theft" | "hail" | "fire";
type Tpl = [Entry["kind"], Entry["author"], string];

/**
 * Filler entries: scheduling, voicemails, estimates, transfers. They never ask for,
 * refuse or pay anything, so they never change a label.
 */
const GENERIC: Tpl[] = [
  ["call", "adjuster", "Called PH at {t}, no answer. LVM with my direct line and the claim number."],
  ["call", "adjuster", "Spoke with PH. {when} works for the visit. Will confirm by email."],
  ["call", "adjuster", "Called {vendor}. They can attend {when}. Gave them the PH mobile."],
  ["call", "adjuster", "Status call to PH went to voicemail at {t}. Left a short message."],
  ["call", "adjuster", "PH returned my call at {t}. Confirmed address and the side gate code for the visit."],
  ["call", "adjuster", "Call with the mortgage servicer. They want a loss draft form. Sent the form to PH."],
  ["call", "adjuster", "LVM for {vendor} to confirm {when}. No call back yet."],
  ["call", "policyholder", "Voicemail from PH, {n} sec, mostly background noise. Could not make out more than the claim number."],
  ["call", "adjuster", "Short call with PH. No new points. Diary set for {n} days."],
  ["call", "adjuster", "Called the desk about the estimate queue. Told {when} at the earliest."],
  ["note", "adjuster", "Diary {n} days."],
  ["note", "adjuster", "File reviewed. Estimate is still with {vendor}. Nothing new from PH."],
  ["note", "adjuster", "Reserve reviewed, no change at this time."],
  ["note", "adjuster", "{n} photos from PH saved to the file. Taken in the {room}."],
  ["note", "adjuster", "Scheduling: {vendor} visit set for {when}, window 8 to 12."],
  ["note", "adjuster", "Sent PH the proof of loss form again. Nothing back yet."],
  ["note", "adjuster", "Policy in force on the loss date. Declarations page saved to the file."],
  ["note", "adjuster", "Estimate v{n} came back from the desk. Under my review."],
  ["note", "adjuster", "Took the file over from {init}. Read the notes. Only the diary is open."],
  ["note", "adjuster", "Team huddle. No change on this file."],
  ["note", "adjuster", "Moved the {vendor} visit by {n} hours at their request. PH told by text."],
  ["note", "adjuster", "Checked the portal. PH has seen the last message. No reply yet."],
  ["note", "adjuster", "Mileage and expense log for the site visit filed. Nothing for PH."],
  ["email", "adjuster", "Email to PH with the document checklist and the portal link."],
  ["email", "adjuster", "Emailed {vendor} the loss address and the PH phone number."],
  ["email", "adjuster", "Sent PH a copy of the inspection summary page for their records."],
  ["email", "policyholder", "Sending the photos of the {room} that you asked for. Taken this morning."],
  ["email", "policyholder", "Thanks for the call. I will be home {when} if the visit fits."],
  ["email", "policyholder", "Could the visit be after 2 pm? I work until then. Thank you."],
  ["email", "policyholder", "Here is the contractor's contact for the walk-through. Phone ends in {n}{n}."],
  ["email", "vendor", "{vendor}: visit booked for {when}. The technician calls 30 minutes before arrival."],
  ["email", "vendor", "{vendor}: our report is in the portal, {n} pages with photos."],
  ["email", "vendor", "{vendor}: we need the gate code for {when}. Please send it to dispatch."],
  ["system", "system", "Claim moved from desk {n} to desk {m}."],
  ["system", "system", "Diary reminder fired. No action taken."],
  ["system", "system", "Document received: {doc}."],
  ["system", "system", "Reserve changed after the estimate update."],
  ["system", "system", "Auto email sent to PH: a claim update is in the portal."],
  ["system", "system", "Task closed: {doc} review."],
  ["system", "system", "Adjuster {init} added to the file as backup."],
];

const KITS: Record<Peril, { vendors: string[]; rooms: string[]; extra: Tpl[] }> = {
  smoke: {
    vendors: ["Cedar Air Services", "Ridgeline Restoration", "Pinon Cleaning Co", "Alder Testing Lab"],
    rooms: ["hallway", "bedroom", "garage", "living room", "attic hatch"],
    extra: [
      ["note", "adjuster", "Air scrubber count on site: {n}. {vendor} checks them {when}."],
      ["email", "vendor", "{vendor}: air readings taken in {n} rooms. Values are in the report."],
      ["note", "adjuster", "Wind and air quality index for the area checked. Index was in the red band that week."],
      ["system", "system", "Lab sample {n}{m} logged by {vendor}."],
      ["call", "adjuster", "{vendor} says the soot wipe samples go to the lab {when}."],
    ],
  },
  water: {
    vendors: ["Bluebell Plumbing", "Harbor Dry Restoration", "Northgate Drying", "Lantern Leak Detection"],
    rooms: ["kitchen", "hallway", "bathroom", "laundry room", "crawl space"],
    extra: [
      ["note", "adjuster", "Drying log day {n}. Readings falling in the {room}."],
      ["email", "vendor", "{vendor}: {n} dehumidifiers and {m} fans on site. Logged in the portal."],
      ["call", "adjuster", "{vendor} says the plumber report is uploaded. Source of the leak is confirmed."],
      ["system", "system", "Moisture map uploaded by {vendor}."],
      ["note", "adjuster", "Equipment pickup planned {when} if readings stay flat."],
    ],
  },
  wind: {
    vendors: ["Summit Roofing", "Tarpline Emergency", "Oakridge Tree Service", "Keystone Builders"],
    rooms: ["roof", "back bedroom", "garage", "porch", "attic"],
    extra: [
      ["note", "adjuster", "Tarp on the {room} checked by {vendor}. It is holding."],
      ["email", "vendor", "{vendor}: measured {n} slopes. Sketch and photos are in the portal."],
      ["call", "adjuster", "{vendor} says the tree removal quote is coming {when}."],
      ["system", "system", "Weather report for the loss date added: gusts logged at {n}{m} mph."],
      ["note", "adjuster", "Roofer asked for the shingle sample back. Will pass it on {when}."],
    ],
  },
  theft: {
    vendors: ["Granite Locksmith", "Cobalt Alarm Services", "Mercer Appraisals", "Willow Glass Repair"],
    rooms: ["bedroom", "garage", "office", "front door", "back patio"],
    extra: [
      ["note", "adjuster", "Police report copy requested. Case number is on the file."],
      ["email", "policyholder", "Sending a list with {n} more serial numbers. The rest are in the safe, I will check them."],
      ["call", "adjuster", "{vendor} confirms the door was forced from the outside. Photos are in the file."],
      ["system", "system", "Index search for the listed serial numbers run. No hits."],
      ["note", "adjuster", "Camera clip from the neighbor saved to the file. {n} minutes long."],
    ],
  },
  hail: {
    vendors: ["Prairie Roof Inspection", "Stonebridge Exteriors", "Clearwater Gutters", "Meridian Siding"],
    rooms: ["roof", "garage", "gutters", "siding", "windows"],
    extra: [
      ["note", "adjuster", "{vendor} marked {n} test squares on the {room}. Photos in the file."],
      ["email", "vendor", "{vendor}: hail size chart and slope diagram are in the portal."],
      ["system", "system", "Hail swath map for the loss date added to the file."],
      ["call", "adjuster", "{vendor} wants {when} for the second slope. Told them to go ahead."],
      ["note", "adjuster", "Age of the roof is {n} years per the declarations. Noted for the estimate."],
    ],
  },
  fire: {
    vendors: ["Emberstone Restoration", "Harlow Board-up", "Fairview Contents Service", "Tamarack Builders"],
    rooms: ["kitchen", "dining room", "hallway", "garage", "utility room"],
    extra: [
      ["note", "adjuster", "Fire department report copy received. Cause is listed as cooking."],
      ["email", "vendor", "{vendor}: the site is secured and fenced. Keys are with the PH."],
      ["call", "adjuster", "{vendor} says the demo scope is {n} pages. Review set for {when}."],
      ["system", "system", "Contents inventory sheet {n} of {m} received."],
      ["note", "adjuster", "Smoke detector battery check noted in the fire report. Nothing for the claim."],
    ],
  },
};

const WHEN = ["tomorrow", "in 3 days", "early next week", "end of this week", "in about 10 days", "this afternoon", "next week", "after the holiday"];
const INIT = ["MK", "RT", "JL", "DS", "AP", "CN", "EV"];
const DOC = ["photo set", "contractor estimate draft", "ID copy", "mortgage statement", "proof of loss, unsigned", "vendor W-9", "inspection checklist", "repair photos"];

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeNoise(claimId: string, peril: Peril) {
  const rnd = mulberry32([...claimId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const kit = KITS[peril];
  const pool = [...GENERIC, ...kit.extra, ...kit.extra];
  const seen = new Set<string>();
  const fill = (s: string) =>
    s
      .replaceAll("{t}", () => `${9 + Math.floor(rnd() * 8)}:${pick(["05", "15", "30", "45", "50"])}`)
      .replaceAll("{when}", () => pick(WHEN))
      .replaceAll("{vendor}", () => pick(kit.vendors))
      .replaceAll("{room}", () => pick(kit.rooms))
      .replaceAll("{init}", () => pick(INIT))
      .replaceAll("{doc}", () => pick(DOC))
      .replaceAll("{n}", () => String(2 + Math.floor(rnd() * 8)))
      .replaceAll("{m}", () => String(2 + Math.floor(rnd() * 8)));
  const makeNext = (): { kind: Entry["kind"]; author: Entry["author"]; text: string } => {
    for (let i = 0; i < 60; i++) {
      const [kind, author, tpl] = pick(pool);
      const text = fill(tpl);
      if (!seen.has(text)) {
        seen.add(text);
        return { kind, author, text };
      }
    }
    // shortcut: pool is finite, an exhausted pool gets a numbered diary line, upgrade by adding templates
    const text = `Diary note ${seen.size + 1}. No change, nothing to action.`;
    seen.add(text);
    return { kind: "note", author: "adjuster", text };
  };
  return { makeNext };
}
