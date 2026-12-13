import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { POP_SIZE, RINGED_COUNT, SCENE_SEED, evolveGa, ringedSpread } from "./model";
import { SIGMA_MAX, SIGMA_MIN, START, checkMet } from "./checks";

describe("genetic-algorithm finish", () => {
  it("registers genetic-algorithm as a plate lesson", () => {
    expect(isPlateLesson("genetic-algorithm")).toBe(true);
  });

  it("connects model, starts and checks end to end", () => {
    const none = { lowSeen: false, highSeen: false };
    const g0 = evolveGa(POP_SIZE, 0, 0.25, SCENE_SEED);
    const g12 = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(g0.best.loss).toBeCloseTo(0.582, 3);
    expect(g12.best.loss).toBeCloseTo(0.4291, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeCloseTo(0.1821, 3);

    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: none })).toBe(false);
    expect(
      checkMet({ step: 0, controls: { season: 12, sigma: 0.25 }, settled: true, seen: none }),
    ).toBe(true);

    const low = evolveGa(POP_SIZE, 8, SIGMA_MIN, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, SIGMA_MAX, SCENE_SEED);
    expect(low.diversity).toBeCloseTo(0.0357, 3);
    expect(mid.diversity).toBeCloseTo(0.3502, 3);
    expect(high.diversity).toBeCloseTo(1.0255, 3);
    expect(
      checkMet({ step: 1, controls: START[1], settled: true, seen: { lowSeen: true, highSeen: true } }),
    ).toBe(true);
  });
});
