import { describe, expect, it } from "vitest";
import { checkMet, noteLeader, restsOn, type CheckInputs } from "./checks";

const COS30 = Math.cos((30 * Math.PI) / 180);
const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({
  step, value: step / 5, dragging: false, cos: COS30, dot: 3.1, len: 1.8, cosI: COS30, leadersSeen: ["cat"], topCos: "cat", topDot: "cat", ...o,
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

  it("II: rest with no shadow, anywhere in the step", () => {
    expect(checkMet(at(1, { cos: 0 }))).toBe(true);
    expect(checkMet(at(1, { cos: 0.029, value: 0.18 }))).toBe(true);
    expect(checkMet(at(1, { cos: 0.031 }))).toBe(false);
    expect(checkMet(at(1, { cos: 0, dragging: true }))).toBe(false);
  });

  it("III: rest with the dot product below zero", () => {
    expect(checkMet(at(2, { dot: -2.1 }))).toBe(true);
    expect(checkMet(at(2, { dot: 0.01 }))).toBe(false);
    expect(checkMet(at(2, { dot: -2.1, dragging: true }))).toBe(false);
  });

  it("IV: at the station, a doubled and the angle the same", () => {
    expect(checkMet(at(3, { len: 3.6 }))).toBe(true);
    expect(checkMet(at(3, { len: 3.49 }))).toBe(false);
    expect(checkMet(at(3, { len: 3.6, cos: COS30 + 0.01 }))).toBe(false);
    expect(checkMet(at(3, { len: 3.6, value: 0.5 }))).toBe(false);
  });

  it("V: the ledger's leader has changed at least once", () => {
    expect(checkMet(at(4))).toBe(false);
    expect(checkMet(at(4, { leadersSeen: ["cat", "dog"] }))).toBe(true);
    expect(checkMet(at(4, { leadersSeen: ["cat", "dog"], dragging: true }))).toBe(false);
  });

  it("VI: length changed the order", () => {
    expect(checkMet(at(5, { topCos: "car", topDot: "truck" }))).toBe(true);
    expect(checkMet(at(5))).toBe(false);
    expect(checkMet(at(5, { topCos: "car", topDot: "truck", value: 0.9 }))).toBe(false);
  });

  it("is false for an unknown step", () => {
    expect(checkMet(at(9))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});

describe("noteLeader", () => {
  it("keeps each leader once", () => {
    expect(noteLeader(["cat"], "cat")).toEqual(["cat"]);
    expect(noteLeader(["cat"], "dog")).toEqual(["cat", "dog"]);
  });
});
