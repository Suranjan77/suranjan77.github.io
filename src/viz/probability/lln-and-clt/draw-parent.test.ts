import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PARENT_BIN, drawParentBand, parentCurvePoints, parentSummary } from "./draw-parent";

describe("draw-parent", () => {
  it("pins bin and scoop wheel coordinates to the design", () => {
    expect([PARENT_BIN.x0, PARENT_BIN.y0, PARENT_BIN.x1, PARENT_BIN.y1]).toEqual([200, 130, 1150, 400]);
    expect([PARENT_BIN.wheelCx, PARENT_BIN.wheelCy]).toEqual([1180, 300]);
    expect(PARENT_BIN.wheelCx + PARENT_BIN.wheelR).toBeLessThan(1430);
  });

  it("formats the exponential moments as mean 0.19, spread 0.18", () => {
    expect(parentSummary("skewed")).toBe("mean 0.19, spread 0.18");
    expect(parentSummary("uniform")).toBe("mean 0.50, spread 0.29");
    expect(parentSummary("spike")).toBe("mean 0.58, spread 0.01");
  });

  it("keeps every curve point inside the bin floor and top", () => {
    for (const id of ["skewed", "bimodal", "uniform", "spike"] as const) {
      const pts = parentCurvePoints(id);
      expect(pts).toHaveLength(97);
      const minY = Math.min(...pts.map((p) => p[1]));
      const maxY = Math.max(...pts.map((p) => p[1]));
      expect(minY).toBeCloseTo(PARENT_BIN.curveTopY, 6);
      expect(maxY).toBeLessThanOrEqual(PARENT_BIN.floorY + 1e-6);
    }
  });

  it("cuts deterministic strokes for every grain", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawParentBand(a, "skewed", 0);
    drawParentBand(b, "skewed", 0);
    expect(a.count()).toBeGreaterThan(20);
    expect(b.count()).toBe(a.count());
  });
});
