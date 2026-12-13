import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs, type Seen } from "./checks";
import { entropy, setProbability } from "./model";

const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];
const U = [0.2, 0.2, 0.2, 0.2, 0.2];
const BRIM = setProbability(U, 0, 1); // wheat brim-full: [0.996, 0.001, 0.001, 0.001, 0.001]

const none: Seen = { qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false };
const at = (over: Partial<Seen>): Seen => ({ ...none, ...over });

describe("step 1 — quote the slate under a sack they moved", () => {
  it("nothing dragged, nothing passed", () => {
    expect(checkMet({ step: 0, controls: { p: U, q: Q50 }, seen: none })).toBe(false);
  });
  it("a hand on the belief sacks is the whole fact", () => {
    expect(checkMet({ step: 0, controls: { p: U, q: Q50 }, seen: at({ qMoved: true }) })).toBe(true);
  });
});

describe("step 2 — both extremes reached and read", () => {
  it("level alone is half the check", () => {
    expect(checkMet({ step: 1, controls: { p: U, q: Q50 }, seen: at({ pLevel: true }) })).toBe(false);
  });
  it("both extremes together shut the step", () => {
    expect(checkMet({ step: 1, controls: { p: U, q: Q50 }, seen: at({ pLevel: true, pCertain: true }) })).toBe(true);
  });
  it("the witnesses are real readings, not labels", () => {
    const levelish = [0.22, 0.2, 0.2, 0.19, 0.19];
    expect(Math.abs(entropy(levelish) - Math.log2(5))).toBeLessThan(0.01);
    expect(entropy(BRIM)).toBeLessThan(0.05);
  });
});

describe("step 3 — pour, then nudge the truth by hand", () => {
  it("a nudge without the pour is not the swap witness", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ pNudged: true }) })).toBe(false);
  });
  it("the pour alone shut the gap but proved nothing about direction", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ poured: true }) })).toBe(false);
  });
  it("pour plus a hand nudge is the whole fact", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ poured: true, pNudged: true }) })).toBe(true);
  });
});

describe("step 4 — the loss collapses to one slate", () => {
  it("brim-full truth pays exactly one slate's number", () => {
    expect(checkMet({ step: 3, controls: { p: BRIM, q: Q50 }, seen: none })).toBe(true);
  });
  it("even with every slate at the floor, the collapse holds", () => {
    const floorQ = [0.996, 0.001, 0.001, 0.001, 0.001];
    expect(checkMet({ step: 3, controls: { p: BRIM, q: floorQ }, seen: none })).toBe(true);
  });
  it("a near-certain drag is not brim-full", () => {
    const nearly = setProbability(U, 0, 0.9);
    expect(checkMet({ step: 3, controls: { p: nearly, q: Q50 }, seen: none })).toBe(false);
  });
});

describe("out of range", () => {
  it("no step beyond three answers yes", () => {
    expect(checkMet({ step: 4, controls: { p: U, q: Q50 }, seen: at({ qMoved: true }) })).toBe(false);
  });
});
