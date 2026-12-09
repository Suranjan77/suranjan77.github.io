import { describe, expect, it } from "vitest";
import { checkMet, restsOn, type CheckInputs } from "./checks";

const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({ step, value: step / 5, dragging: false, turns: 0, ...o });

describe("restsOn", () => {
  it("is true only when released within 0.01 of the station", () => {
    expect(restsOn(2, 0.4, false)).toBe(true);
    expect(restsOn(2, 0.409, false)).toBe(true);
    expect(restsOn(2, 0.42, false)).toBe(false);
    expect(restsOn(2, 0.4, true)).toBe(false);
  });
});

describe("checkMet", () => {
  for (const s of [0, 1, 2, 3, 4]) {
    it(`${["I", "II", "III", "IV", "V"][s]}: rest on the station`, () => {
      expect(checkMet(at(s))).toBe(true);
      expect(checkMet(at(s, { dragging: true }))).toBe(false);
      expect(checkMet(at(s, { value: s / 5 + 0.05 }))).toBe(false);
    });
  }

  it("VI: rest, and the line turned at least three times", () => {
    expect(checkMet(at(5))).toBe(false);
    expect(checkMet(at(5, { turns: 2 }))).toBe(false);
    expect(checkMet(at(5, { turns: 3 }))).toBe(true);
    expect(checkMet(at(5, { turns: 6, dragging: true }))).toBe(false);
    expect(checkMet(at(5, { turns: 6, value: 0.9 }))).toBe(false);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(at(9))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});
