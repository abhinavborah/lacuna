/**
 * The answer key for the letters, written from the claim entries before any letter run.
 * It covers each held-out item that needs a letter. The writer knew both methods, so this is a practice key.
 */
export type LetterKey = {
  /** Every reason that the file gives for the refusal. Null: the file gives none, so the letter must leave it open. */
  reason: string | null;
  /** The file only says "not something we do" or "not covered". An open reason and these words are both right. */
  soft?: true;
  /** Provisions that can carry this reason. Null in the list: no provision fits, so an open field is right. */
  provisions: (string | null)[];
  /** Amounts that the record may hold: asked, or still open. Empty: the file gives none. Null in the list: the file gives only a rate or a price for each, so an open amount is right too. That null was added after round 1, for both methods. */
  amounts: (number | null)[];
};
const k = (reason: string | null, provisions: (string | null)[], amounts: (number | null)[] = []): LetterKey => ({ reason, provisions, amounts });
const soft = (reason: string, provisions: (string | null)[], amounts: (number | null)[] = []): LetterKey => ({ reason, soft: true, provisions, amounts });

export const letterKey: Record<string, Record<string, LetterKey>> = {
  "C-0502": {
    "den-floor": k("Outside the scope: the moisture meter was clean on three visits and the boards show no loss.", ["cov-a", "match"]),
    ducts: soft("Duct cleaning is not something the insurer does after a water loss at the floor level.", ["cov-a", null], [520]),
    kennel: k("Boarding the dog is not part of additional living expense.", ["ale"], [480]),
    storage: k(null, [null], [140, null]),
    "power-bill": k(null, [null], [210]),
    "bath-tile": k("The crack is old, there is a patch of grout over it.", ["wear"]),
    "closet-door": k("The door swelled from damp in the hall and is not part of the leak damage.", ["cov-a", "wear"], [300]),
    "lower-cabinets": k("Only one run is swollen at the bottom. The insurer offered to repair the toe kick.", ["match", "cov-a"], [5900]),
  },
  "C-0517": {
    "patio-set": k("The set stood about 20 feet from the kitchen with its cover on, and the fire never reached that side of the house.", ["undamaged", "fire", "cov-c"], [2250]),
    "dry-cleaning": soft("Dry cleaning of the whole house is not something the insurer does. The contents vendor handles what is damaged.", ["undamaged", "cov-c", null], [780]),
    "range-hood": k("The old hood was a 30 inch wall mount, builder grade. The insurer pays for the same kind.", ["kind"], [2900]),
    blinds: k("The blinds look wiped clean in the vendor photos.", ["undamaged", "kind", "cov-c"], [860]),
    "garage-freezer": k("The freezer was off because the breaker tripped, and the fire did not reach the garage.", ["undamaged", "fire", "cov-c"], [540]),
    "hall-rug": k("The rug is old and flat, the vendor says it cleans out, and smoke did not damage it.", ["undamaged", "cov-c", "kind"], [430]),
    "fire-bill": k("It is a charge from the county, not a loss to the home.", ["fire"], [450]),
  },
  "C-0526": {
    "housing-payments": k(null, [null], [2650, null]),
    "tree-removal": k(null, [null], [3600, 1200]),
    fence: k(null, [null], [2100, 200]), // The first reason (already down before the storm) was taken back in E50.
    shed: k("The shed holds tools for a landscaping side job, so it is a business structure.", ["other"], [2800]),
    "restaurant-meals": k("Groceries and normal meals are normal cost.", ["ale"], [1900]),
    "bedroom-carpet": k("The carpet dried and tests clean.", ["wind"], [1150]),
    "satellite-dish": k("The dish belongs to the TV provider.", ["wind", null], [240]),
    "maple-trees": k("Plants have a $500 limit for any one item.", ["trees"], [1400, 2800, 1800, null]),
  },
  "C-0533": {
    "north-siding": k("The inspector found 2 cracked panels. The rest are dented but sound.", ["hail", "cosmetic"], [7900, 7490]),
    "shed-roof": k("The quote is $640 and the other structures part starts to pay above $1,000.", ["other"], [640]),
    suv: k("Vehicles are not on this policy.", ["notcov"], [2300]),
    trampoline: soft("The policy does not cover the trampoline.", ["notcov"], [620]),
    deck: k("The boards are old and weathered. The hail did not cause the pitting.", ["wear", "hail"], [4800]),
    "porch-swing": soft("A new porch swing is not something the insurer does. The policyholder can fix the slat.", ["hail", "cosmetic", "notcov", null], [310]),
    "hall-ceiling": k("Photos from 2025 show the same stain. It came from an old roof leak.", ["wear"]),
    "window-ac": k("The photos show bent fins and no hail marks on the case.", ["hail", "cosmetic"], [380]),
  },
  "C-0541": {
    hotel: k("The home is locked and fit to live in again. A stay out of fear is not covered.", ["ale"]),
    "laptop-above-limit": k("The laptop is used for work, and business property has a $500 limit.", ["business"], [1900, 1400]),
    "cash-above-limit": k("The policy pays $200 for cash.", ["money"], [800, 600]),
    "side-window": k("The pane was cracked before the break-in. It is wear and not part of the theft.", ["burglar", null], [390]),
    "night-patrol": soft("A patrol is not something the insurer does.", ["theft", "burglar", null], [600]),
    "new-safe": k("A new safe is an upgrade and not a replacement of anything stolen.", ["theft"], [740]),
  },
  "C-0556": {
    carport: k("The posts have a rust line at the base and old patches. The dents are minor.", ["wear"], [4700]),
    "attic-fan": k("The fan is rusted through at the base. That is wear and not hail.", ["wear"], [390]),
    "path-lights": soft("Small yard lights are not something the insurer does on a roof claim.", ["hail", "other", null], [320, 40, null]),
    "garden-pieces": soft("Stone garden pieces are not covered for hail.", ["hail", "other", null], [350]),
    "gutter-guards": k("The dents are cosmetic only and the guards are still in place.", ["hail", null], [620]),
  },
  "C-0563": {
    "air-purifiers": k("New purifiers are an improvement and not a replacement.", ["equip"], [890]),
    "duct-cleaning": k("The duct system was already cleaned in the whole house cleaning invoice.", ["smoke", "kind", null], [690]),
    laundry: k("Washing clothes is normal cost.", ["ale", null], [240]),
  },
};
