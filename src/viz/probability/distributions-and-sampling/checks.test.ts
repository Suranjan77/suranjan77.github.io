import { describe, expect, it } from "vitest";
import { PILE_N } from "./model";
import { MIN_FALLEN, START, STEP_COUNT, checkMet, type CheckInputs } from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { n: 0 },
  settled: true,
  seen: { poured: false },
  ...over,
});

describe("START", () => {
  it("defines six step starts matching the design's boards and overlays", () => {
    expect(STEP_COUNT).toBe(6);
    expect(START).toHaveLength(6);
    expect(START[0]).toEqual({ hold: 0, board: "normal", showDensity: false, showInset: false });
    expect(START[1]).toEqual({ hold: 0, board: "normal", showDensity: false, showInset: false });
    expect(START[2]).toEqual({ hold: 1, board: "normal", showDensity: true, showInset: false });
    expect(START[3]).toEqual({ hold: 1, board: "exponential", showDensity: true, showInset: false });
    expect(START[4]).toEqual({ hold: 1, board: "bimodal", showDensity: true, showInset: false });
    expect(START[5]).toEqual({ hold: 1, board: "bimodal", showDensity: true, showInset: true });
  });
});

describe("checkMet", () => {
  it("step 1 (The rule): passes when settled with an empty floor", () => {
    expect(checkMet(at({ step: 0, controls: { n: 0 }, settled: true }))).toBe(true);
    expect(checkMet(at({ step: 0, controls: { n: 1 }, settled: true }))).toBe(false);
    expect(checkMet(at({ step: 0, controls: { n: 0 }, settled: false }))).toBe(false);
  });

  it("step 2 (Falling): requires at least MIN_FALLEN = 1,000 grains fallen", () => {
    expect(MIN_FALLEN).toBe(1000);
    expect(checkMet(at({ step: 1, controls: { n: 0 } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { n: 999 } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { n: 1000 }, settled: false }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { n: 1000 }, settled: true }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { n: PILE_N }, settled: true }))).toBe(true);
  });

  it("steps 3–6: pass when settled at a full pile of 2,000 grains", () => {
    for (const step of [2, 3, 4, 5]) {
      expect(checkMet(at({ step, controls: { n: PILE_N }, settled: true }))).toBe(true);
      expect(checkMet(at({ step, controls: { n: PILE_N - 1 }, settled: true }))).toBe(false);
      expect(checkMet(at({ step, controls: { n: PILE_N }, settled: false }))).toBe(false);
    }
  });

  it("returns false for out-of-range steps", () => {
    expect(checkMet(at({ step: -1, controls: { n: PILE_N } }))).toBe(false);
    expect(checkMet(at({ step: 6, controls: { n: PILE_N } }))).toBe(false);
  });
});
