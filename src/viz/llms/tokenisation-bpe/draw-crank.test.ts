import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { crankPoint, drawCrankFrame, type CrankSpec } from "./draw-crank";

const SPEC: CrankSpec = {
  pivot: [1280, 695],
  radius: 136,
  startAngle: Math.PI * 0.85,
  endAngle: Math.PI * 1.48,
  returnAt: [1030, 720],
};

describe("draw-crank", () => {
  it("moves the crank handle upward along the quadrant arc from notch 0 to 16", () => {
    const lo = crankPoint(0, SPEC);
    const mid = crankPoint(0.5, SPEC);
    const hi = crankPoint(1, SPEC);

    // Pulling from 0 to 1 moves upward (smaller y in world coordinates).
    expect(hi[1]).toBeLessThan(mid[1]);
    expect(mid[1]).toBeLessThan(lo[1]);
    // Every point lies on the circle of radius `SPEC.radius` around `SPEC.pivot`.
    for (const pt of [lo, mid, hi]) {
      const dist = Math.hypot(pt[0] - SPEC.pivot[0], pt[1] - SPEC.pivot[1]);
      expect(dist).toBeCloseTo(SPEC.radius, 5);
    }
  });

  it("cuts the quadrant, 17 notches, pivot and return bracket into B.Ink", () => {
    const ink = new B.Ink();
    drawCrankFrame(ink, SPEC);
    expect(ink.S.length).toBeGreaterThan(22);
  });
});
