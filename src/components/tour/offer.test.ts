import { describe, expect, it } from "vitest";
import { answerOffer, OFFER_KEY, shouldOffer, TAKEN_KEY } from "./offer";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("tour offer", () => {
  it("shows on the first visit", () => {
    expect(shouldOffer(memory())).toBe(true);
  });
  it("shows once: Not now and Start both end it", () => {
    for (const answer of ["later", "start"] as const) {
      const store = memory();
      answerOffer(store, answer);
      expect(store.getItem(OFFER_KEY)).toBe(answer);
      expect(shouldOffer(store)).toBe(false);
    }
  });
  it("marks the tour as taken only on Start", () => {
    const later = memory(), start = memory();
    answerOffer(later, "later");
    answerOffer(start, "start");
    expect(later.getItem(TAKEN_KEY)).toBeNull();
    expect(start.getItem(TAKEN_KEY)).toBe("1");
  });
  it("does not show when the sidebar tour was already taken", () => {
    const store = memory();
    store.setItem(TAKEN_KEY, "1");
    expect(shouldOffer(store)).toBe(false);
  });
  it("does not show and does not throw when storage is blocked", () => {
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(shouldOffer(blocked)).toBe(false);
    expect(() => answerOffer(blocked, "start")).not.toThrow();
  });
});
