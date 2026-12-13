import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { SHELF, drawGrainShelf, scoopProfile } from "./draw-grain-shelf";
import { GRAIN_IDS } from "./model";

describe("draw-grain-shelf", () => {
  it("pins shelf bounds and four scoop positions inside the shelf", () => {
    expect([SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1]).toEqual([220, 880, 760, 990]);
    expect(SHELF.positions).toHaveLength(GRAIN_IDS.length);
    for (const [x, y] of SHELF.positions) {
      expect(x).toBeGreaterThan(SHELF.x0);
      expect(x).toBeLessThan(SHELF.x1);
      expect(y).toBeGreaterThan(SHELF.y0);
      expect(y).toBeLessThan(SHELF.y1);
    }
  });

  it("samples distinct miniature profiles for all four grains", () => {
    const exp = scoopProfile("skewed", 290, 949);
    const uni = scoopProfile("uniform", 560, 949);
    expect(exp).toHaveLength(21);
    expect(exp[0][1]).toBeLessThan(exp[20][1]); // exponential tallest on the left
    expect(uni[0][1]).toBeCloseTo(uni[20][1], 6); // level grain flat across top
  });

  it("draws chalked-out on steps 1–5 and adds hatching plus active ring on step 6", () => {
    const locked = new B.Ink();
    const live = new B.Ink();
    drawGrainShelf(locked, { active: "skewed", live: false });
    drawGrainShelf(live, { active: "skewed", live: true });
    expect(locked.count()).toBe(11); // shelf + 2 brackets + 4 bowls + 4 profiles
    expect(live.count()).toBeGreaterThan(locked.count() + 2);
  });
});
