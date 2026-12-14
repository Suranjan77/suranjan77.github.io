import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { SA_COOLING, SA_DEEP_X, SA_SEED, SA_START_X, SA_STEPS, energy, runAnnealingDetailed } from "./model";
import { START, checkMet } from "./checks";

describe("simulated-annealing finish", () => {
  it("stands registered as a plate lesson", () => {
    expect(isPlateLesson("simulated-annealing")).toBe(true);
  });

  it("joins START, double-well depths, and both step checks end to end", () => {
    expect(START).toHaveLength(4);
    expect(energy(SA_DEEP_X)).toBeLessThan(energy(SA_START_X));

    const cold = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    expect(cold.ridgeCrossings).toBe(0);
    expect(
      checkMet({
        step: 0,
        controls: { tStart: 0.1, strikes: 20, dripRunning: false },
        settled: true,
        seen: { hammered: true, heated: false, dripped: false },
      }),
    ).toBe(true);

    const hot = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    expect(hot.ridgeCrossings).toBe(3);
    expect(hot.xs[SA_STEPS]).toBeCloseTo(1.4702, 3);
    expect(
      checkMet({
        step: 1,
        controls: { tStart: 1.6, strikes: SA_STEPS, dripRunning: false },
        settled: true,
        seen: { hammered: false, heated: true, dripped: true },
      }),
    ).toBe(true);
  });
});