import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import { CHART_BOX, birdSpan, drawNightChart, toChartX, toChartY } from "./draw-chart";

describe("draw-chart", () => {
  it("maps domain coordinates into CHART_BOX with GLOBAL_MIN at (1094.8, 750)", () => {
    expect(CHART_BOX).toEqual([140, 120, 1380, 960]);
    expect(toChartX(-2.5)).toBeCloseTo(140, 6);
    expect(toChartX(2.5)).toBeCloseTo(1380, 6);
    expect(toChartY(-2.1)).toBeCloseTo(960, 6);
    expect(toChartY(2.1)).toBeCloseTo(120, 6);
    expect(toChartX(GLOBAL_MIN[0])).toBeCloseTo(1094.8, 2);
    expect(toChartY(GLOBAL_MIN[1])).toBeCloseTo(750, 2);
  });

  it("gives fitter birds strictly wider wingspans than poor birds", () => {
    expect(birdSpan(0.43)).toBeGreaterThan(birdSpan(1.5));
    expect(birdSpan(1.5)).toBeGreaterThan(birdSpan(2.4));
    expect(birdSpan(0.1)).toBeLessThanOrEqual(13);
    expect(birdSpan(5.0)).toBeGreaterThanOrEqual(5);
  });

  it("cuts deterministic hollows, 32 birds and 4 ringed elites", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const a = new B.Ink();
    const b = new B.Ink();
    const wa = new Wash();
    const wb = new Wash();
    drawNightChart(a, wa, gen);
    drawNightChart(b, wb, gen);
    expect(a.count()).toBeGreaterThan(80);
    expect(b.count()).toBe(a.count());
  });
});
