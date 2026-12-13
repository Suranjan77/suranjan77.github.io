import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, runSearch } from "./model";
import {
  EXPEDITIONS_RAIL,
  MARCH_RAIL,
  detentX,
  drawExpeditions,
  marchHandleX,
} from "./draw-expeditions";

describe("draw-expeditions", () => {
  it("maps restarts 1..8 evenly along EXPEDITIONS_RAIL", () => {
    expect(detentX(1)).toBeCloseTo(EXPEDITIONS_RAIL.x0, 6);
    expect(detentX(8)).toBeCloseTo(EXPEDITIONS_RAIL.x1, 6);
    expect(detentX(4) - detentX(3)).toBeCloseTo(320 / 7, 4);
  });

  it("maps march progress 0..1 along MARCH_RAIL with clamping", () => {
    expect(marchHandleX(0)).toBe(MARCH_RAIL.x0);
    expect(marchHandleX(1)).toBe(MARCH_RAIL.x1);
    expect(marchHandleX(-0.5)).toBe(MARCH_RAIL.x0);
    expect(marchHandleX(1.5)).toBe(MARCH_RAIL.x1);
  });

  it("cuts two cross strokes per bivouac plus both control rails", () => {
    const run1 = runSearch("hill", 1, BUDGET, SCENE_SEED);
    const run8 = runSearch("hill", 8, BUDGET, SCENE_SEED);
    const ink1 = new B.Ink();
    const ink8 = new B.Ink();
    drawExpeditions(ink1, run1, 1, 0);
    drawExpeditions(ink8, run8, 8, 1);
    expect(ink1.count()).toBeGreaterThan(10);
    // 7 additional bivouac crosses = 14 additional strokes
    expect(ink8.count() - ink1.count()).toBe(14);
  });
});
