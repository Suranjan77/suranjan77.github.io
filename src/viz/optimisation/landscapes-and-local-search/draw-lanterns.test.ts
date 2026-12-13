import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, runSearch } from "./model";
import { drawLanterns, refusedTickOffsets, visiblePrefix } from "./draw-lanterns";

describe("draw-lanterns", () => {
  it("slices a path cleanly by progress and always keeps the bivouac start", () => {
    const path: [number, number][] = [[0, 0], [0.2, 0.2], [0.4, 0.4], [0.6, 0.6]];
    expect(visiblePrefix(path, 0)).toHaveLength(1);
    expect(visiblePrefix(path, 0.5)).toHaveLength(2);
    expect(visiblePrefix(path, 1)).toHaveLength(4);
    expect(visiblePrefix([], 1)).toEqual([]);
  });

  it("places deterministic refused-step tick offsets around a head", () => {
    const a = refusedTickOffsets([500, 400], 4);
    const b = refusedTickOffsets([500, 400], 4);
    expect(a).toHaveLength(4);
    expect(a).toEqual(b);
    for (const [x, y] of a) {
      const d = Math.hypot(x - 500, y - 400);
      expect(d).toBeGreaterThanOrEqual(12);
      expect(d).toBeLessThanOrEqual(30);
    }
  });

  it("draws 1 lantern head for 1 climber and 8 lantern heads for 8 expeditions", () => {
    const run1 = runSearch("hill", 1, BUDGET, SCENE_SEED);
    const ink1 = new B.Ink();
    const wash1 = new Wash();
    const heads1 = drawLanterns(ink1, wash1, run1, "hill", 1);
    expect(heads1).toHaveLength(1);
    expect(ink1.count()).toBeGreaterThan(5);

    const run8 = runSearch("hill", 8, BUDGET, SCENE_SEED);
    const ink8 = new B.Ink();
    const wash8 = new Wash();
    const heads8 = drawLanterns(ink8, wash8, run8, "hill", 1);
    expect(heads8).toHaveLength(8);
    expect(ink8.count()).toBeGreaterThan(ink1.count());
  });

  it("draws a single lantern head in blind random mode", () => {
    const run = runSearch("random", 1, BUDGET, SCENE_SEED);
    const ink = new B.Ink();
    const wash = new Wash();
    const heads = drawLanterns(ink, wash, run, "random", 1);
    expect(heads).toHaveLength(1);
    expect(ink.count()).toBeGreaterThan(20);
  });
});
