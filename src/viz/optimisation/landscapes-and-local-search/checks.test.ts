import { describe, expect, it } from "vitest";
import { SPENT_TOL, START, checkMet, type CheckInputs, type Seen } from "./checks";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";

const none: Seen = { sent: false, eightSelected: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins step 1 with 1 climber, feeling walk and full oil, and step 2 with oil as left", () => {
    expect(START[0]).toEqual({ mode: "hill", restarts: 1, progress: 0 });
    expect(START[1]).toEqual({ mode: "hill", restarts: 1, progress: 1 });
  });
});

describe("step 1 — one climber gets trapped", () => {
  it("fails at arrival while oil is still full", () => {
    expect(checkMet(at())).toBe(false);
  });

  it("passes once the single climber spends its oil in feeling mode and traps outside the ring", () => {
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 1, progress: 1 } })),
    ).toBe(true);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
  });

  it("rejects unsettled motion, blind mode, or multiple expeditions", () => {
    expect(
      checkMet(at({ settled: false, controls: { mode: "hill", restarts: 1, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "random", restarts: 1, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 2, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ controls: { mode: "hill", restarts: 1, progress: SPENT_TOL - 0.05 } })),
    ).toBe(false);
  });
});

describe("step 2 — restarts find the global pit", () => {
  it("fails at arrival with only 1 expedition", () => {
    expect(checkMet(at({ step: 1, controls: { ...START[1] } }))).toBe(false);
  });

  it("passes when raised to 8 expeditions and sent, entering the dashed ring on expedition 6", () => {
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 8, progress: 1 } })),
    ).toBe(true);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit?.expedition).toBe(6);
    expect(hit?.measure).toBe(112);
  });

  it("rejects blind mode, fewer than 8 expeditions, or unspent oil", () => {
    expect(
      checkMet(at({ step: 1, controls: { mode: "random", restarts: 8, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 5, progress: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { mode: "hill", restarts: 8, progress: 0.4 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 1, settled: false, controls: { mode: "hill", restarts: 8, progress: 1 } })),
    ).toBe(false);
  });
});

describe("out of range", () => {
  it("returns false for unknown steps", () => {
    expect(checkMet(at({ step: -1, controls: { mode: "hill", restarts: 1, progress: 1 } }))).toBe(false);
    expect(checkMet(at({ step: 2, controls: { mode: "hill", restarts: 8, progress: 1 } }))).toBe(false);
  });
});
