/** Set by the sidebar "Take the tour" button and by "Start the tour" here. */
export const TAKEN_KEY = "lacuna-tour";
/** The answer to the first-visit offer: "start" or "later". */
export const OFFER_KEY = "lacuna-tour-offer";

type Store = Pick<Storage, "getItem" | "setItem">;

/** Offer the tour only once per browser, and never after it was taken. */
export function shouldOffer(store: Store): boolean {
  try {
    return !store.getItem(TAKEN_KEY) && !store.getItem(OFFER_KEY);
  } catch {
    // Storage is blocked, so the answer cannot be kept. Do not ask on every page.
    return false;
  }
}

/** Keep the answer. "start" also marks the tour as taken, like the sidebar button. */
export function answerOffer(store: Store, answer: "start" | "later") {
  try {
    store.setItem(OFFER_KEY, answer);
    if (answer === "start") store.setItem(TAKEN_KEY, "1");
  } catch {}
}
