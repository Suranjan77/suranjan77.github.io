import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { WALL, drawChalkWall, expectedColCount, spreadBarWidth } from "./draw-chalk-wall";
import { parentOf } from "./model";

describe("draw-chalk-wall", () => {
  it("stays inside the plate border (x1 = 1830 < 1850)", () => {
    expect([WALL.x0, WALL.y0, WALL.x1, WALL.y1]).toEqual([1430, 130, 1830, 830]);
    expect(WALL.x1).toBeLessThan(1850);
  });

  it("computes the exact normal peak count and √30 bar narrowing", () => {
    const exp = parentOf("skewed");
    expect(expectedColCount(exp.mean, exp.mean, exp.sd, 5)).toBeCloseTo(153.1, 0);
    expect(expectedColCount(exp.mean, exp.mean, exp.sd, 30)).toBeCloseTo(374.9, 0);
    expect(spreadBarWidth(30)).toBeCloseTo(40.17, 2);
  });

  it("leaves the wall blank on step 1, draws tallies at n = 1, and adds the bell from n = 5", () => {
    const blankInk = new B.Ink();
    const blankGeo = drawChalkWall(blankInk, new Wash(), { wallOpen: false, grain: "skewed", scoops: 1 });
    expect(blankInk.count()).toBe(2); // frame + baseline only
    expect(blankGeo.bellPoints).toHaveLength(0);

    const n1Ink = new B.Ink();
    const n1Geo = drawChalkWall(n1Ink, new Wash(), { wallOpen: true, grain: "skewed", scoops: 1 });
    expect(n1Ink.count()).toBeGreaterThan(100);
    expect(n1Geo.bellPoints).toHaveLength(0);

    const n5Geo = drawChalkWall(new B.Ink(), new Wash(), { wallOpen: true, grain: "skewed", scoops: 5 });
    expect(n5Geo.bellPoints).toHaveLength(97);

    const n30Geo = drawChalkWall(new B.Ink(), new Wash(), { wallOpen: true, grain: "skewed", scoops: 30 });
    expect(n30Geo.sigmaText).toBe("σ/√30 = 0.033");
    expect(n30Geo.ratioText).toBe("5.5× narrower");
  });
});
