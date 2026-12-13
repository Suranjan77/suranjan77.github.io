import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { words } from "./model";
import { ROSE, drawWordRose, queryTip, wordTip } from "./draw-word-rose";

describe("draw-word-rose", () => {
  it("keeps all ten word tips inside the 210 px rose in reach mode and on the 150 px rim in direction mode", () => {
    for (const w of words) {
      const reach = wordTip(w.vector, "reach");
      expect(Math.hypot(reach[0] - ROSE.cx, reach[1] - ROSE.cy)).toBeLessThan(ROSE.r);

      const dir = wordTip(w.vector, "direction");
      expect(Math.hypot(dir[0] - ROSE.cx, dir[1] - ROSE.cy)).toBeCloseTo(ROSE.unitR, 6);
    }
  });

  it("places the query rod tip at radius 192 and cuts deterministic ink", () => {
    const qt = queryTip(120);
    expect(Math.hypot(qt[0] - ROSE.cx, qt[1] - ROSE.cy)).toBeCloseTo(ROSE.queryR, 6);

    const reachInk = new B.Ink();
    drawWordRose(reachInk, 120, "reach", false);
    const dirInk = new B.Ink();
    drawWordRose(dirInk, 120, "direction", false);
    expect(dirInk.count()).toBe(reachInk.count() + 1); // adds the unit rim ring
  });
});
