import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { FLATTENED3, I3, INSIDE_OUT3, STRETCH3 } from "./model";
import { PLAN, drawFootprintInk, planPolygon } from "./draw-footprint";

describe("draw-footprint", () => {
  it("keeps every lesson matrix's footprint inside the (1330, 800)–(1660, 980) plan box", () => {
    expect([PLAN.x0, PLAN.y0, PLAN.x1, PLAN.y1]).toEqual([1330, 800, 1660, 980]);
    for (const m of [I3, STRETCH3, FLATTENED3, INSIDE_OUT3]) {
      const { pts } = planPolygon(m);
      expect(pts).toHaveLength(4);
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(PLAN.x0);
        expect(x).toBeLessThanOrEqual(PLAN.x1);
        expect(y).toBeGreaterThanOrEqual(PLAN.y0);
        expect(y).toBeLessThanOrEqual(PLAN.y1);
      }
    }
  });

  it("flags INSIDE_OUT3 as reversed with signed area −1.60 and cuts extra cross-hatch", () => {
    const rigid = planPolygon(I3);
    const inside = planPolygon(INSIDE_OUT3);
    expect(rigid.reversed).toBe(false);
    expect(rigid.signedArea).toBeCloseTo(1, 12);
    expect(inside.reversed).toBe(true);
    expect(inside.signedArea).toBeCloseTo(-1.6, 12);

    const inkRigid = new B.Ink();
    const inkInside = new B.Ink();
    drawFootprintInk(inkRigid, I3);
    drawFootprintInk(inkInside, INSIDE_OUT3);
    expect(inkRigid.count()).toBeGreaterThan(8);
    expect(inkInside.count()).toBeGreaterThan(inkRigid.count());
  });
});
