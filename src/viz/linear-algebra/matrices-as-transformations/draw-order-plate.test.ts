import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { AB, BA } from "./model";
import { CRADLES, ORDER_BOX, drawOrderPlate, projectMiniSolid } from "./draw-order-plate";

describe("draw-order-plate", () => {
  it("pins the toggle box to the design coordinates and A33's choice anchors", () => {
    expect([ORDER_BOX.x0, ORDER_BOX.y0, ORDER_BOX.x1, ORDER_BOX.y1]).toEqual([1330, 620, 1620, 720]);
    expect([ORDER_BOX.abX, ORDER_BOX.cy]).toEqual([1405, 670]);
    expect([ORDER_BOX.baX, ORDER_BOX.cy]).toEqual([1545, 670]);
  });

  it("projects AB and BA into visibly distinct 2D solids in their cradles", () => {
    const abPts = projectMiniSolid(AB, CRADLES.leftCx, CRADLES.cy);
    const baPts = projectMiniSolid(BA, CRADLES.leftCx, CRADLES.cy);
    expect(abPts).toHaveLength(8);
    expect(baPts).toHaveLength(8);
    // Corner (1,1,1) is index 7 — AB and BA land at different screen offsets
    const diff = Math.hypot(abPts[7][0] - baPts[7][0], abPts[7][1] - baPts[7][1]);
    expect(diff).toBeGreaterThan(8);
  });

  it("cuts the toggle and both cradles deterministically for either order", () => {
    const ab = new B.Ink();
    const ba = new B.Ink();
    drawOrderPlate(ab, "AB", 4);
    drawOrderPlate(ba, "BA", 4);
    expect(ab.count()).toBeGreaterThan(25);
    expect(ba.count()).toBeGreaterThan(25);
  });
});
