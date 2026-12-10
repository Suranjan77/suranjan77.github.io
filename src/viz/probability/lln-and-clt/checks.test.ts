import { describe, expect, it } from "vitest";
import { checkMet, restsOn, type CheckInputs } from "./checks";

const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  value: step / 5,
  dragging: false,
  parentsSeen: step === 5 ? 2 : 1,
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

  it("II: rest at the second station", () => {
    expect(checkMet(at(1))).toBe(true);
    expect(checkMet(at(1, { value: 0.3 }))).toBe(false);
  });

  it("III: rest at the third station", () => {
    expect(checkMet(at(2))).toBe(true);
    expect(checkMet(at(2, { dragging: true }))).toBe(false);
  });

  it("IV: rest at the fourth station", () => {
    expect(checkMet(at(3))).toBe(true);
    expect(checkMet(at(3, { value: 0.65 }))).toBe(false);
  });

  it("V: rest at the fifth station", () => {
    expect(checkMet(at(4))).toBe(true);
    expect(checkMet(at(4, { value: 0.75 }))).toBe(false);
  });

  it("VI: rest at the sixth station having seen two parents", () => {
    expect(checkMet(at(5))).toBe(true);
    expect(checkMet(at(5, { parentsSeen: 4 }))).toBe(true);
    expect(checkMet(at(5, { parentsSeen: 1 }))).toBe(false);
    expect(checkMet(at(5, { dragging: true }))).toBe(false);
    expect(checkMet(at(5, { value: 0.95 }))).toBe(false);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(at(6))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});
