import { describe, expect, it } from "vitest";
import {
  HOLLOW_SPREAD_TOL,
  SIGMA_MAX,
  SIGMA_MIN,
  START,
  checkMet,
  type CheckInputs,
  type Seen,
} from "./checks";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";

const none: Seen = { lowSeen: false, highSeen: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins step 1 at season 0 and step 2 at season 12, both with sigma = 0.25", () => {
    expect(START[0]).toEqual({ season: 0, sigma: 0.25 });
    expect(START[1]).toEqual({ season: 12, sigma: 0.25 });
    expect(SIGMA_MIN).toBe(0.02);
    expect(SIGMA_MAX).toBe(0.85);
  });
});

describe("step 1 — selection pulls toward deep basins", () => {
  it("fails at season 0 and before season 12", () => {
    expect(checkMet(at())).toBe(false);
    expect(checkMet(at({ controls: { season: 11, sigma: 0.25 } }))).toBe(false);
  });

  it("passes at season 12 with sigma = 0.25 once settled", () => {
    expect(checkMet(at({ controls: { season: 12, sigma: 0.25 } }))).toBe(true);
    expect(checkMet(at({ settled: false, controls: { season: 12, sigma: 0.25 } }))).toBe(false);
    expect(HOLLOW_SPREAD_TOL).toBe(0.35);
  });

  it("rejects excessive scatter where ringed elites cannot sit in one hollow", () => {
    expect(checkMet(at({ controls: { season: 12, sigma: 0.85 } }))).toBe(false);
  });
});

describe("step 2 — too little vs too much mutation", () => {
  it("requires both low and high scatter extremes to be witnessed", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: true, highSeen: false } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: false, highSeen: true } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { lowSeen: true, highSeen: true } }))).toBe(true);
  });

  it("confirms the diversity glass really empties at 0.02 and fills at 0.85", () => {
    const low = evolveGa(POP_SIZE, 8, SIGMA_MIN, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, SIGMA_MAX, SCENE_SEED);
    expect(low.diversity).toBeLessThan(0.1);
    expect(mid.diversity).toBeGreaterThan(low.diversity);
    expect(mid.diversity).toBeLessThan(high.diversity);
    expect(high.diversity).toBeGreaterThan(0.9);
  });
});

describe("out of range", () => {
  it("returns false for unknown step indices", () => {
    expect(checkMet(at({ step: -1 }))).toBe(false);
    expect(checkMet(at({ step: 2, seen: { lowSeen: true, highSeen: true } }))).toBe(false);
  });
});
