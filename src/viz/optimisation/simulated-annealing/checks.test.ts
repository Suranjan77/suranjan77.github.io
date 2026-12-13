import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

describe("simulated-annealing checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = { step: 0, controls: { tStart: 0.1, strikes: 0, dripRunning: false }, settled: false, seen: {} };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});