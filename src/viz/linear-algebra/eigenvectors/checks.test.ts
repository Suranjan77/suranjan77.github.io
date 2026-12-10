import { describe, expect, it } from "vitest";
import { ALIGNED, MIN_APPLICATIONS, SETTLED_DEG, checkMet, restsOn, type CheckInputs } from "./checks";

const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  value: step / 5,
  dragging: false,
  cos: 1,
  applications: 0,
  offLine: 90,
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

  it("II: rest with the needle along its spoke", () => {
    expect(checkMet(at(1, { cos: 1 }))).toBe(true);
    expect(checkMet(at(1, { cos: -1 }))).toBe(true);
    expect(checkMet(at(1, { cos: ALIGNED - 0.001 }))).toBe(false);
    expect(checkMet(at(1, { cos: 1, value: 0.3 }))).toBe(false);
  });

  it("III: rest at the station, a flip needs nothing more", () => {
    expect(checkMet(at(2))).toBe(true);
    expect(checkMet(at(2, { value: 0.5 }))).toBe(false);
  });

  it("IV: rest at the station, a shear needs nothing more", () => {
    expect(checkMet(at(3))).toBe(true);
    expect(checkMet(at(3, { dragging: true }))).toBe(false);
  });

  it("V: rest at the station, a rotation needs nothing more", () => {
    expect(checkMet(at(4))).toBe(true);
    expect(checkMet(at(4, { value: 0.9 }))).toBe(false);
  });

  it("VI: at the last station, three or more applications and settled on the line", () => {
    expect(checkMet(at(5, { applications: MIN_APPLICATIONS, offLine: 1 }))).toBe(true);
    expect(checkMet(at(5, { applications: MIN_APPLICATIONS - 1, offLine: 0 }))).toBe(false);
    expect(checkMet(at(5, { applications: 6, offLine: SETTLED_DEG }))).toBe(false);
    expect(checkMet(at(5, { applications: 6, offLine: 0.5 }))).toBe(true);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(at(9))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});