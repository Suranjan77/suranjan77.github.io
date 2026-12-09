import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

const at = (step: number, o: Partial<CheckInputs> = {}): CheckInputs => ({
  step, value: step / 5, dragging: false, farthest: 0, count: 1, sampler: "ddim", countsSeen: [1], samplersSeen: ["ddim"], off: 0.5, ...o,
});

describe("checkMet", () => {
  it("I: a small excursion from the static, and back to rest", () => {
    expect(checkMet(at(0))).toBe(false);
    expect(checkMet(at(0, { farthest: 0.08 }))).toBe(true);
    expect(checkMet(at(0, { farthest: 0.08, dragging: true }))).toBe(false);
    expect(checkMet(at(0, { farthest: 0.08, value: 0.05 }))).toBe(false);
  });

  it("II: rest in the blur, between the static and home", () => {
    expect(checkMet(at(1, { value: 0.2 }))).toBe(true);
    expect(checkMet(at(1, { value: 0.17 }))).toBe(true);
    expect(checkMet(at(1, { value: 0.01 }))).toBe(false);
    expect(checkMet(at(1, { value: 0.39 }))).toBe(false);
    expect(checkMet(at(1, { value: 0.2, dragging: true }))).toBe(false);
  });

  it("III: rest at home", () => {
    expect(checkMet(at(2))).toBe(true);
    expect(checkMet(at(2, { value: 0.37 }))).toBe(false);
  });

  it("IV: one step, once the run is cut", () => {
    expect(checkMet(at(3))).toBe(true);
    expect(checkMet(at(3, { off: null }))).toBe(false);
    expect(checkMet(at(3, { count: 2 }))).toBe(false);
  });

  it("V: change the step count and find the panes again", () => {
    expect(checkMet(at(4, { count: 8, countsSeen: [8], off: 0.2 }))).toBe(false);
    expect(checkMet(at(4, { count: 13, countsSeen: [8, 13], off: 0.14 }))).toBe(true);
    expect(checkMet(at(4, { count: 2, countsSeen: [8, 5, 3, 2], off: 0.5 }))).toBe(false);
  });

  it("VI: both samplers seen", () => {
    expect(checkMet(at(5, { sampler: "ddpm", samplersSeen: ["ddpm"] }))).toBe(false);
    expect(checkMet(at(5, { sampler: "ddim", samplersSeen: ["ddpm", "ddim"] }))).toBe(true);
    expect(checkMet(at(5, { samplersSeen: ["ddpm", "ddim"], off: null }))).toBe(false);
  });

  it("never outside the six steps", () => {
    expect(checkMet(at(6))).toBe(false);
    expect(checkMet(at(-1))).toBe(false);
  });
});
