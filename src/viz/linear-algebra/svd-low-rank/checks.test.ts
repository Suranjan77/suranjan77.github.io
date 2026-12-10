import { describe, expect, it } from "vitest";
import { ENOUGH, MIN_K_CHANGES, checkMet, restsOn, type CheckInputs } from "./checks";

const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  value: step / 5,
  dragging: false,
  kChanges: 0,
  energy: 1,
  ...o,
});

describe("restsOn", () => {
  it("is true only when released within 0.01 of the station", () => {
    expect(restsOn(2, 0.4, false)).toBe(true);
    expect(restsOn(2, 0.409, false)).toBe(true);
    expect(restsOn(2, 0.42, false)).toBe(false);
    expect(restsOn(2, 0.4, true)).toBe(false);
  });
});

describe("checkMet", () => {
  it("I: rest at the first station", () => {
    expect(checkMet(at(0))).toBe(true);
    expect(checkMet(at(0, { dragging: true }))).toBe(false);
    expect(checkMet(at(0, { value: 0.05 }))).toBe(false);
  });

  it("II: rest at the station, the stretch needs nothing more", () => {
    expect(checkMet(at(1))).toBe(true);
    expect(checkMet(at(1, { value: 0.3 }))).toBe(false);
  });

  it("III: rest at the station, the second turn needs nothing more", () => {
    expect(checkMet(at(2))).toBe(true);
    expect(checkMet(at(2, { value: 0.5 }))).toBe(false);
  });

  it("IV: rest at the station, a single layer needs nothing more", () => {
    expect(checkMet(at(3))).toBe(true);
    expect(checkMet(at(3, { dragging: true }))).toBe(false);
  });

  it("V: at the station with at least two changes of k", () => {
    expect(checkMet(at(4, { kChanges: MIN_K_CHANGES }))).toBe(true);
    expect(checkMet(at(4, { kChanges: MIN_K_CHANGES - 1 }))).toBe(false);
    expect(checkMet(at(4, { kChanges: 5, value: 0.7 }))).toBe(false);
  });

  it("VI: at the station with a k that keeps enough of the ink", () => {
    expect(checkMet(at(5, { energy: ENOUGH }))).toBe(true);
    expect(checkMet(at(5, { energy: 0.92 }))).toBe(false);
    expect(checkMet(at(5, { energy: 0.99, value: 0.9 }))).toBe(false);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(at(9))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});