import { describe, expect, it } from "vitest";
import { START, checkMet, type CheckInputs, type Seen } from "./checks";

const none: Seen = { flown: false, tuned: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("pins both steps to the scattered opening state", () => {
    expect(START).toHaveLength(4);
    expect(START[0]).toEqual({ w: 0.72, c2: 1.4, flight: 0 });
    expect(START[1]).toEqual({ w: 0.72, c2: 1.4, flight: 0 });
  });
});

describe("step 1 — flock convergence", () => {
  it("does not pass at arrival before flying", () => {
    expect(checkMet(at())).toBe(false);
  });

  it("passes after 60 flights at w = 0.72, c2 = 1.4 once settled", () => {
    expect(
      checkMet(at({ controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(true);
  });

  it("rejects mid-flight or unsettled states", () => {
    expect(
      checkMet(at({ controls: { w: 0.72, c2: 1.4, flight: 20 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
    expect(
      checkMet(at({ settled: false, controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
  });

  it("rejects a prematurely collapsed run on step 1", () => {
    expect(
      checkMet(at({ controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(false);
  });
});

describe("step 2 — premature collapse", () => {
  it("does not pass at arrival or with balanced settings", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(
      checkMet(at({ step: 1, controls: { w: 0.72, c2: 1.4, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(false);
  });

  it("passes when w = 0.2 and c2 = 2.8 collapse onto a local trap", () => {
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: true } })),
    ).toBe(true);
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 30 }, seen: { flown: true, tuned: true } })),
    ).toBe(true);
  });

  it("requires both tuning and flying, and rejects out-of-range steps", () => {
    expect(
      checkMet(at({ step: 1, controls: { w: 0.2, c2: 2.8, flight: 60 }, seen: { flown: true, tuned: false } })),
    ).toBe(false);
    expect(checkMet(at({ step: 2, seen: { flown: true, tuned: true } }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
