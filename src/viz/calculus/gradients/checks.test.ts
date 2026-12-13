import { describe, expect, it } from "vitest";
import { checkMet, START, type CheckInputs } from "./checks";

const seen0 = { along: 0, summit: false, pit: false, maxClimb: false, minClimb: false };

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { pin: { x: -1, y: -0.8 }, theta: 0 },
  seen: { ...seen0 },
  ...over,
});

describe("START", () => {
  it("pins the five arrival states", () => {
    expect(START).toHaveLength(5);
    expect(START.map((s) => s.pin)).toEqual([
      { x: -1, y: -0.8 },
      { x: 0.6, y: 0.4 },
      { x: 0, y: -1 },
      { x: 0.5, y: -0.5 },
      { x: 0, y: 0 },
    ]);
    for (const s of START) expect(s.theta).toBe(0);
  });
});

describe("checkMet", () => {
  it("step 1 wants the pin risen east and north from its start", () => {
    expect(checkMet(at({ controls: { pin: { x: -0.8, y: -0.6 }, theta: 0 } }))).toBe(true); // WALK on both axes, exactly
    expect(checkMet(at({ controls: { pin: { x: -0.5, y: -0.3 }, theta: 0 } }))).toBe(true);
    expect(checkMet(at({ controls: { pin: { x: -0.9, y: -0.8 }, theta: 0 } }))).toBe(false); // east by only 0.1
    expect(checkMet(at({ controls: { pin: { x: -1, y: -0.6 }, theta: 0 } }))).toBe(false);   // north only
    expect(checkMet(at({ controls: { pin: { x: -1.2, y: -0.6 }, theta: 0 } }))).toBe(false); // west, not east
  });

  it("step 2 wants the pin in the summit country — the pit does not count", () => {
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1, y: -1 }, theta: 0 } }))).toBe(true);
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1.2, y: -1.2 }, theta: 0 } }))).toBe(true); // 0.283 ≤ REACH
    expect(checkMet(at({ step: 1, controls: { pin: { x: 1.4, y: -1.4 }, theta: 0 } }))).toBe(false); // 0.566 > REACH
    expect(checkMet(at({ step: 1, controls: { pin: { x: -1, y: 1 }, theta: 0 } }))).toBe(false);     // at the pit
  });

  it("step 3 wants one contour stretch walked along", () => {
    expect(checkMet(at({ step: 2, seen: { ...seen0, along: 1 } }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...seen0, along: 2 } }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...seen0 } }))).toBe(false);
  });

  it("step 4 wants both extremes found by swing", () => {
    expect(checkMet(at({ step: 3, seen: { ...seen0, maxClimb: true, minClimb: true } }))).toBe(true);
    expect(checkMet(at({ step: 3, seen: { ...seen0, maxClimb: true } }))).toBe(false);
    expect(checkMet(at({ step: 3, seen: { ...seen0, minClimb: true } }))).toBe(false);
  });

  it("step 5 wants both benchmarks reached", () => {
    expect(checkMet(at({ step: 4, seen: { ...seen0, summit: true, pit: true } }))).toBe(true);
    expect(checkMet(at({ step: 4, seen: { ...seen0, summit: true } }))).toBe(false);
    expect(checkMet(at({ step: 4, seen: { ...seen0, pit: true } }))).toBe(false);
  });

  it("says no to a step it does not know", () => {
    expect(checkMet(at({ step: 5 }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
