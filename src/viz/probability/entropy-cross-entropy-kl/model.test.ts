import { describe, expect, it } from "vitest";
import {
  CROPS,
  crossEntropy,
  entropy,
  FLOOR,
  kl,
  perplexity,
  setProbability,
  surprisal,
} from "./model";

const U = [0.2, 0.2, 0.2, 0.2, 0.2];      // level grain: five equal sacks
const P = [0.45, 0.25, 0.2, 0.07, 0.03];  // today's truth row — the drags below start here
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];  // a lopsided belief row

describe("the five sacks", () => {
  it("wheat, barley, oats, rye, beans — left to right on the floor", () => {
    expect(CROPS).toEqual(["wheat", "barley", "oats", "rye", "beans"]);
    expect(FLOOR).toBe(0.001);
  });
});

describe("surprise is exact at the powers of one half", () => {
  it("½ costs 1 bit, ¼ costs 2, 1/1024 costs 10 — to the last double", () => {
    expect(surprisal([0.5])[0]).toBe(1);
    expect(surprisal([0.25])[0]).toBe(2);
    expect(surprisal([1 / 1024])[0]).toBe(10);
  });
});

describe("entropy — the unavoidable slat", () => {
  it("uniform over five crops is log₂ 5 bits", () => {
    expect(entropy(U)).toBeCloseTo(Math.log2(5), 12);
  });
  it("one certain crop costs nothing at all", () => {
    expect(entropy([1, 0, 0, 0, 0])).toBe(0);
  });
});

describe("setProbability — grain conserved, row sums to one", () => {
  it("a drag to ½ lands exactly there; the others keep their proportions", () => {
    const dragged = setProbability(P, 0, 0.5);
    expect(dragged[0]).toBe(0.5);
    expect(dragged.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(dragged[1] / dragged[2]).toBe(0.25 / 0.2);
  });
  it("dragging oats to 0.6 gives the clean row", () => {
    expect(setProbability(P, 2, 0.6)).toEqual([0.225, 0.125, 0.6, 0.035, 0.015]);
  });
  it("brimming wheat from level grain lands at exactly 1 − 4·FLOOR", () => {
    const brimmed = setProbability(U, 0, 1);
    expect(brimmed[0]).toBe(0.996);
    expect(brimmed.every((x) => x > 0)).toBe(true);
  });
  it("brimming from the lopsided truth row still leaves every sack positive", () => {
    const brimmed = setProbability(P, 0, 1);
    expect(brimmed.every((x) => x > 0)).toBe(true);
  });
});

describe("the gap and the price", () => {
  it("cross-entropy is entropy plus the KL gap, to a double's breath", () => {
    expect(entropy(U) + kl(U, Q50)).toBeCloseTo(crossEntropy(U, Q50), 12);
  });
  it("the gap shuts to zero exactly when the rows match", () => {
    expect(kl(U, U)).toBe(0);
  });
  it("and it is not a distance: swapping the rows changes it", () => {
    expect(kl(U, Q50)).not.toBe(kl(Q50, U));
  });
});

describe("the training loss collapses to one slate", () => {
  it("with a certain truth, cross-entropy is just −log₂ q(wheat)", () => {
    expect(crossEntropy([1, 0, 0, 0, 0], Q50)).toBe(surprisal(Q50)[0]);
    expect(crossEntropy([1, 0, 0, 0, 0], Q50)).toBe(1);
  });
  it("perplexity is two to that power: here, 2", () => {
    expect(perplexity([1, 0, 0, 0, 0], Q50)).toBe(2);
  });
});

describe("the floor keeps every slate finite", () => {
  it("the floor row still sums to one and its entropy is finite", () => {
    const floorRow = [1 - 4 * FLOOR, FLOOR, FLOOR, FLOOR, FLOOR];
    expect(floorRow.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(Number.isFinite(entropy(floorRow))).toBe(true);
  });
  it("the deepest slate reads log₂ 1000 bits — never ∞", () => {
    expect(surprisal([FLOOR])[0]).toBeCloseTo(Math.log2(1000), 12);
  });
});
