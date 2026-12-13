import { describe, expect, it } from "vitest";
import { checkMet, START, type CheckInputs } from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { wheel: 0.01 },
  settled: true,
  seen: { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 },
  ...over,
});

describe("START", () => {
  it("pins the six arrival states", () => {
    expect(START).toHaveLength(6);
    expect(START.map((s) => s.town)).toEqual(["fresh", "fresh", "ill-done", "sifted", "fresh", "cart"]);
    for (const s of START) expect(s.wheel).toBe(0.01);
  });
});

describe("checkMet", () => {
  it("step 1 wants the wheel at the bottom of its travel", () => {
    expect(checkMet(at({ controls: { wheel: 0.01 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.0125 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.0075 } }))).toBe(true);
    expect(checkMet(at({ controls: { wheel: 0.015 } }))).toBe(false);
    expect(checkMet(at({ controls: { wheel: 0.005 } }))).toBe(false);
  });

  it("step 1 does not care whether anything is moving", () => {
    expect(checkMet(at({ settled: false }))).toBe(true);
  });

  it("step 2 wants the nine ill in the cart and nobody else", () => {
    const nine = { cartIll: 9, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 1, seen: nine }))).toBe(true);
    expect(checkMet(at({ step: 1, settled: false, seen: nine }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...nine, cartWell: 1 } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...nine, cartIll: 8 } }))).toBe(false);
  });

  it("step 3 wants the healthy to outnumber the ill more than five to one", () => {
    const sifted = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 2, seen: sifted }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...sifted, cartWell: 45 } }))).toBe(false);
    expect(checkMet(at({ step: 2, settled: false, seen: sifted }))).toBe(false);
  });

  it("step 4 wants the full cart of 59 with all nine ill", () => {
    const full = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    expect(checkMet(at({ step: 3, seen: full }))).toBe(true);
    expect(checkMet(at({ step: 3, seen: { ...full, cartWell: 49 } }))).toBe(false);
    expect(checkMet(at({ step: 3, seen: { ...full, cartIll: 8, cartWell: 51 } }))).toBe(false);
  });

  it("step 5 wants the wheel at 1 in 5 or higher", () => {
    expect(checkMet(at({ step: 4, controls: { wheel: 0.2 } }))).toBe(true);
    expect(checkMet(at({ step: 4, controls: { wheel: 0.4 } }))).toBe(true);
    expect(checkMet(at({ step: 4, controls: { wheel: 0.195 } }))).toBe(false);
    expect(checkMet(at({ step: 4, settled: false, controls: { wheel: 0.4 } }))).toBe(false);
  });

  it("step 6 wants 8 of the 11 second-round positives to be ill", () => {
    const eight = { cartIll: 0, cartWell: 0, secondIll: 8, secondWell: 3 };
    expect(checkMet(at({ step: 5, seen: eight }))).toBe(true);
    expect(checkMet(at({ step: 5, seen: { ...eight, secondWell: 4 } }))).toBe(false);
    expect(checkMet(at({ step: 5, seen: { ...eight, secondIll: 7, secondWell: 4 } }))).toBe(false);
    expect(checkMet(at({ step: 5, settled: false, seen: eight }))).toBe(false);
  });

  it("says no to a step it does not know", () => {
    expect(checkMet(at({ step: 6 }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
