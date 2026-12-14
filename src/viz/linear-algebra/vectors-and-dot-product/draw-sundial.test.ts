import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { DIAL, drawDialFace, drawRodA, tipOf } from "./draw-sundial";

describe("draw-sundial", () => {
  it("places rod b tip at (766, 455) and starting rod a inside the 270 px rim", () => {
    const bTip = tipOf(0, 2);
    expect(bTip[0]).toBeCloseTo(766, 6);
    expect(bTip[1]).toBeCloseTo(455, 6);

    const aStart = tipOf(30, 1.8);
    expect(Math.hypot(aStart[0] - DIAL.cx, aStart[1] - DIAL.cy)).toBeCloseTo(1.8 * DIAL.scale, 6);
    expect(Math.hypot(aStart[0] - DIAL.cx, aStart[1] - DIAL.cy)).toBeLessThan(DIAL.r);

    const aDouble = tipOf(30, 2.0);
    expect(Math.hypot(aDouble[0] - DIAL.cx, aDouble[1] - DIAL.cy)).toBeCloseTo(2.0 * DIAL.scale, 6);
    expect(Math.hypot(aDouble[0] - DIAL.cx, aDouble[1] - DIAL.cy)).toBeLessThan(DIAL.r);
  });

  it("cuts a deterministic dial face and rod a into B.Ink", () => {
    const face = new B.Ink();
    drawDialFace(face);
    expect(face.count()).toBeGreaterThanOrEqual(28); // 2 rings + 24 ticks + star + rod b

    const r1 = new B.Ink();
    const r2 = new B.Ink();
    drawRodA(r1, 30, 1.8, false);
    drawRodA(r2, 30, 1.8, true);
    expect(r1.count()).toBe(r2.count());
    expect(r1.count()).toBeGreaterThanOrEqual(3);
  });
});
