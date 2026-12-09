import { describe, expect, it } from "vitest";
import { applyTurn, checkMet, FLAT, MAXFREE, parseYaw, restsOn, type CheckInputs } from "./checks";

const base = (over: Partial<CheckInputs>): CheckInputs => ({
  step: 0, value: 0, dragging: false, stations: 6, farthest: 0, turn: 0, ordersSeen: ["AB"], det: 1, ...over,
});
const at = (i: number) => i / 5;

describe("restsOn (B1: arriving is not enough; the mark must come to rest)", () => {
  it("is true only when released within 0.01 of the station", () => {
    expect(restsOn(2, at(2), false, 6)).toBe(true);
    expect(restsOn(2, at(2) + 0.009, false, 6)).toBe(true);
    expect(restsOn(2, at(2) + 0.02, false, 6)).toBe(false);
    expect(restsOn(2, at(2), true, 6)).toBe(false); // still held
  });
});

describe("checkMet", () => {
  it("step 0: dragged at least 0.05 away and released back on station I (B2)", () => {
    expect(checkMet(base({ step: 0, farthest: 0 }))).toBe(false); // nothing done
    expect(checkMet(base({ step: 0, farthest: 0.04 }))).toBe(false);
    expect(checkMet(base({ step: 0, farthest: 0.05 }))).toBe(true);
    expect(checkMet(base({ step: 0, farthest: 0.2, value: 0.2 }))).toBe(false); // not back at rest
  });

  it("step 1: at rest on the shear and turned past 0.6 rad", () => {
    expect(checkMet(base({ step: 1, value: at(1), turn: 0.59 }))).toBe(false);
    expect(checkMet(base({ step: 1, value: at(1), turn: 0.61 }))).toBe(true);
    expect(checkMet(base({ step: 1, value: at(2), turn: 1 }))).toBe(false);
  });

  it("step 2: at rest on the stretch with |det| within 0.15 of 2", () => {
    expect(checkMet(base({ step: 2, value: at(2), det: 2 }))).toBe(true);
    expect(checkMet(base({ step: 2, value: at(2), det: 1.8 }))).toBe(false);
    expect(checkMet(base({ step: 2, value: at(2), det: 2, dragging: true }))).toBe(false);
  });

  it("step 3: at rest on the flattening with |det| under FLAT", () => {
    expect(checkMet(base({ step: 3, value: at(3), det: 0.02 }))).toBe(true);
    expect(checkMet(base({ step: 3, value: at(3), det: FLAT + 0.01 }))).toBe(false);
    expect(checkMet(base({ step: 3, value: at(2), det: 0.02 }))).toBe(false);
  });

  it("step 4: both A·B and B·A seen", () => {
    expect(checkMet(base({ step: 4, value: at(4), ordersSeen: ["AB"] }))).toBe(false);
    expect(checkMet(base({ step: 4, value: at(4), ordersSeen: ["AB", "BA"] }))).toBe(true);
  });

  it("step 5: det below zero, at rest, and the solid turned past 0.85π", () => {
    expect(checkMet(base({ step: 5, value: 1, det: -2, turn: Math.PI * 0.84 }))).toBe(false);
    expect(checkMet(base({ step: 5, value: 1, det: -2, turn: Math.PI * 0.86 }))).toBe(true);
    expect(checkMet(base({ step: 5, value: 1, det: 2, turn: Math.PI }))).toBe(false);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(base({ step: 9 }))).toBe(false);
  });
});

describe("applyTurn (B4: a clamped turn doesn't count)", () => {
  it("adds the turn to yaw and the tally", () => {
    expect(applyTurn(0, 0, 0.2)).toEqual({ yaw: 0.2, turn: 0.2 });
  });
  it("clamps yaw to ±MAXFREE and tallies only the change actually applied", () => {
    const r = applyTurn(MAXFREE - 0.1, 1, 0.5);
    expect(r.yaw).toBeCloseTo(MAXFREE, 10);
    expect(r.turn).toBeCloseTo(1.1, 10);
    expect(applyTurn(MAXFREE, 1, 0.5).turn).toBe(1); // pushing against the stop adds nothing
    expect(applyTurn(-MAXFREE, 1, -0.5).yaw).toBeCloseTo(-MAXFREE, 10);
  });
});

describe("parseYaw (B5)", () => {
  it("returns 0 for NaN, missing or infinite input", () => {
    expect(parseYaw(null)).toBe(0);
    expect(parseYaw("abc")).toBe(0);
    expect(parseYaw("Infinity")).toBe(0);
  });
  it("clamps to ±MAXFREE", () => {
    expect(parseYaw("0.3")).toBeCloseTo(0.3, 10);
    expect(parseYaw("9")).toBeCloseTo(MAXFREE, 10);
    expect(parseYaw("-9")).toBeCloseTo(-MAXFREE, 10);
  });
});
