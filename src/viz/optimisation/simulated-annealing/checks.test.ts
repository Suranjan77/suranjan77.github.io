import { describe, expect, it } from "vitest";
import { START, checkMet, type CheckInputs, type Seen } from "./checks";

const none: Seen = { hammered: false, heated: false, dripped: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { ...START[0] },
  settled: true,
  seen: none,
  ...over,
});

describe("START", () => {
  it("begins both steps cold at T0 = 0.1 with drip stopped", () => {
    expect(START).toHaveLength(2);
    expect(START[0]).toEqual({ tStart: 0.1, strikes: 0, dripRunning: false });
    expect(START[1]).toEqual({ tStart: 0.1, strikes: 0, dripRunning: false });
  });
});

describe("step 1 — frozen in the shallow trap", () => {
  it("does not pass before 20 hammer strikes", () => {
    expect(checkMet(at())).toBe(false);
    expect(
      checkMet(at({ controls: { tStart: 0.1, strikes: 10, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(false);
  });

  it("passes after 20 cold strikes with zero ridge crossings", () => {
    expect(
      checkMet(at({ controls: { tStart: 0.1, strikes: 20, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(true);
  });

  it("rejects hot settings on step 1", () => {
    expect(
      checkMet(at({ controls: { tStart: 1.6, strikes: 20, dripRunning: false }, seen: { ...none, hammered: true } })),
    ).toBe(false);
  });
});

describe("step 2 — vaulting the barrier", () => {
  it("does not pass cold or mid-schedule", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
    expect(
      checkMet(at({
        step: 1,
        controls: { tStart: 1.6, strikes: 40, dripRunning: false },
        seen: { hammered: false, heated: true, dripped: true },
      })),
    ).toBe(false);
  });

  it("passes when T0 = 1.6 runs to step 120 and settles in the deep right hollow", () => {
    expect(
      checkMet(at({
        step: 1,
        controls: { tStart: 1.6, strikes: 120, dripRunning: false },
        seen: { hammered: false, heated: true, dripped: true },
      })),
    ).toBe(true);
  });

  it("rejects out-of-range steps", () => {
    expect(checkMet(at({ step: 2, seen: { hammered: true, heated: true, dripped: true } }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});