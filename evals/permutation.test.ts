import { expect, it } from "vitest";
import { signFlip } from "./permutation";

it("gives the exact p value", () => {
  expect(signFlip([1, 1, 1])).toBe(0.25);
  expect(signFlip([0, 0])).toBe(1);
  expect(signFlip([1, -1, 2, 0])).toBe(0.75); // 6 of the 8 sums of 1, 1 and 2 are 2 or more
});
