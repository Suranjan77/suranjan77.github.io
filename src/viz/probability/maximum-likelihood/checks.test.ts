import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — P81 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { mu: 1, sigma: 0.8, outlier: false },
      settled: false,
      seen: {},
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});