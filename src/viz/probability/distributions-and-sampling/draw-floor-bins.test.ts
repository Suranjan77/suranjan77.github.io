import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BIN_COUNT, DEFAULT_SEED, PILE_N, distributions, drawSamples, pileCounts } from "./model";
import {
  FLOOR,
  densityCurvePoints,
  drawDensityCurve,
  drawFloor,
  drawPile,
  heightForDensity,
  scalePeak,
  xToFloor,
} from "./draw-floor-bins";

describe("draw-floor-bins", () => {
  it("spans 40 bins of 23.5 px from x = 560 to x = 1500 at y = 950", () => {
    expect(FLOOR.x1 - FLOOR.x0).toBe(BIN_COUNT * FLOOR.binW);
    expect(xToFloor(-4)).toBe(560);
    expect(xToFloor(0)).toBe(1030);
    expect(xToFloor(4)).toBe(1500);
    expect(FLOOR.y - FLOOR.maxPileH).toBe(730); // clears board underside lip (710) by 20 px
  });

  it("cuts exactly 43 floor entries (top line, bottom line, 41 bin chases)", () => {
    const ink = new B.Ink();
    drawFloor(ink);
    expect(ink.count()).toBe(43);
  });

  it("cuts one stipple dot per grain inside WINDOW", () => {
    const d = distributions.normal;
    const xs = drawSamples(d, PILE_N, DEFAULT_SEED);
    const full = pileCounts(xs);
    const fPeak = scalePeak(d, full);

    const empty = new B.Ink();
    drawPile(empty, new Array<number>(BIN_COUNT).fill(0), fPeak);
    expect(empty.count()).toBe(0);

    const fullInk = new B.Ink();
    drawPile(fullInk, full, fPeak);
    expect(fullInk.count()).toBe(PILE_N);
  });

  it("scales the true density curve p(x) within [730, 950] and cuts it as 1 stroke", () => {
    for (const d of [distributions.normal, distributions.exponential, distributions.bimodal]) {
      const full = pileCounts(drawSamples(d, PILE_N, DEFAULT_SEED));
      const fPeak = scalePeak(d, full);
      const pts = densityCurvePoints(d, fPeak);
      expect(pts).toHaveLength(FLOOR.curveSamples + 1);
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(FLOOR.x0);
        expect(x).toBeLessThanOrEqual(FLOOR.x1);
        expect(y).toBeGreaterThanOrEqual(FLOOR.y - FLOOR.maxPileH - 1e-9);
        expect(y).toBeLessThanOrEqual(FLOOR.y + 1e-9);
      }
      expect(heightForDensity(fPeak, fPeak)).toBe(FLOOR.maxPileH);

      const ink = new B.Ink();
      drawDensityCurve(ink, d, fPeak);
      expect(ink.count()).toBe(1);
    }
  });
});
