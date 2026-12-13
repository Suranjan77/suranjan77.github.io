import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CRANK, crankX, drawSeasonCrank } from "./draw-crank";

describe("draw-crank", () => {
  it("maps seasons 0, 12 and 20 cleanly along CRANK rail with clamping", () => {
    expect(crankX(0)).toBe(CRANK.x0);
    expect(crankX(20)).toBe(CRANK.x1);
    expect(crankX(12)).toBeCloseTo(892, 6);
    expect(crankX(-2)).toBe(CRANK.x0);
    expect(crankX(99)).toBe(CRANK.x1);
  });

  it("cuts deterministic rack, ticks and handle entries", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSeasonCrank(a, 0);
    drawSeasonCrank(b, 12);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
