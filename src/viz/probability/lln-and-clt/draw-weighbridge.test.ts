import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BRIDGE, beamAngle, chuteYAt, drawWeighbridge } from "./draw-weighbridge";

describe("draw-weighbridge", () => {
  it("pins weighbridge box and clears the crank and shelf", () => {
    expect([BRIDGE.x0, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1]).toEqual([420, 620, 1180, 780]);
    expect(BRIDGE.x1).toBeLessThan(1330 - 85); // clears crank left edge (1245)
    expect(BRIDGE.y1).toBeLessThan(880); // clears grain shelf top
    expect(chuteYAt(1330)).toBeCloseTo(553.33, 2);
    expect(700 - 85 - chuteYAt(1330)).toBeGreaterThan(60); // clears crank top by > 60 px
  });

  it("tilts the beam proportionally to sack weight and stays level when empty", () => {
    expect(beamAngle(null)).toBe(0);
    expect(beamAngle(0.5)).toBe(0);
    expect(beamAngle(0.19)).toBeLessThan(0);
    expect(beamAngle(0.8)).toBeGreaterThan(0);
  });

  it("adds sack strokes when wallOpen is true", () => {
    const empty = new B.Ink();
    const loaded = new B.Ink();
    drawWeighbridge(empty, { wallOpen: false, weight: null, scoops: 1 });
    drawWeighbridge(loaded, { wallOpen: true, weight: 0.2, scoops: 5 });
    expect(loaded.count()).toBeGreaterThan(empty.count());
  });
});
