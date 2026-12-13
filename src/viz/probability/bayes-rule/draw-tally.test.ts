import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawPlank, tallyLines } from "./draw-tally";

const TALLY = [1395, 930, 1800, 1005] as const; // the frozen LAYOUT.tally span
const FLOOR = 1027; // the plate's inner hairline: border[3] − 9

describe("tallyLines", () => {
  it("steps one to three count the cart, blank until somebody lands", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(0, zero)).toEqual([]);
    expect(tallyLines(1, zero)).toEqual([]);
    expect(tallyLines(2, zero)).toEqual([]);
    expect(tallyLines(1, { ...zero, cartIll: 9 })).toEqual(["ill 9 · well 0 · in the cart 9"]);
    expect(tallyLines(2, { ...zero, cartIll: 9, cartWell: 50 })).toEqual(["ill 9 · well 50 · in the cart 59"]);
  });

  it("steps four and five state the ratio — counted, not computed", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(3, { ...zero, cartIll: 9, cartWell: 50 })).toEqual(["9 of 59 — about 1 in 7"]); // round(6.56) = 7
    expect(tallyLines(4, { ...zero, cartIll: 180, cartWell: 40 })).toEqual(["180 of 220"]); // ill-majority earns no phrase
    expect(tallyLines(3, { ...zero, cartIll: 5, cartWell: 5 })).toEqual(["5 of 10 — about 1 in 2"]); // exactly twice the ill
    expect(tallyLines(3, { ...zero, cartIll: 5, cartWell: 4 })).toEqual(["5 of 9"]); // one short of twice
    expect(tallyLines(4, { ...zero, cartWell: 20 })).toEqual(["0 of 20"]); // no ill, no ratio
  });

  it("step six swaps to the second test and adds the tail line", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(5, zero)).toEqual([]); // the board waits for the second test
    // the cart's counts are left behind — the board reads the second test only
    expect(tallyLines(5, { ...zero, cartIll: 9, cartWell: 50 })).toEqual([]);
    expect(tallyLines(5, { ...zero, secondIll: 8, secondWell: 3 })).toEqual([
      "8 of 11",
      "the first answer became the second question",
    ]);
  });
});

describe("drawPlank", () => {
  it("cuts under exactly one group — four strokes at any time", () => {
    const ink = new B.Ink();
    drawPlank(ink, TALLY, FLOOR);
    expect(ink.groups()).toEqual(["tally"]);
    expect(ink.count("tally")).toBe(4); // the double-ruled frame and its two legs
  });

  it("the same span always cuts the same plank", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawPlank(a, TALLY, FLOOR);
    drawPlank(b, TALLY, FLOOR);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("tally")).toBe(b.count("tally"));
  });
});
