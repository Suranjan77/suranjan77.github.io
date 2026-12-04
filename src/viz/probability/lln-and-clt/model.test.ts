import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import { histogram, moments, presetIds, runningMean, sampleMeans, sampleStats, sampler, shapeFrom, shapePresets } from "./model";

describe("law of large numbers and central limit theorem", () => {
  it("computes the moments of a uniform shape exactly", () => {
    const m = moments(shapeFrom(() => 1));
    expect(m.mean).toBeCloseTo(0.5, 12);
    expect(m.variance).toBeCloseTo(1 / 12, 12);
  });

  it("samples match the shape's moments", () => {
    for (const id of presetIds) {
      const shape = shapeFrom(shapePresets[id].f);
      const draw = sampler(shape);
      const rng = createRng(3);
      const xs = Float64Array.from({ length: 40000 }, () => draw(rng));
      const s = sampleStats(xs);
      const m = moments(shape);
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd).toBeCloseTo(m.sd, 2);
    }
  });

  it("settles the running mean on the true mean (LLN)", () => {
    const shape = shapeFrom(shapePresets.skewed.f);
    const m = moments(shape);
    const run = runningMean(shape, 20000, createRng(9));
    expect(Math.abs(run[19999] - m.mean)).toBeLessThan(4 * (m.sd / Math.sqrt(20000)));
    expect(Math.abs(run[19999] - m.mean)).toBeLessThan(Math.abs(run[4] - m.mean) + 1e-9);
  });

  it("shrinks the spread of means like σ/√n", () => {
    const shape = shapeFrom(shapePresets.bimodal.f);
    const m = moments(shape);
    for (const n of [1, 4, 16, 64]) {
      const s = sampleStats(sampleMeans(shape, n, 6000, createRng(n)));
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeGreaterThan(0.95);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeLessThan(1.05);
    }
  });

  it("makes means less skewed as n grows (CLT)", () => {
    const shape = shapeFrom(shapePresets.skewed.f);
    const skew1 = sampleStats(sampleMeans(shape, 1, 20000, createRng(1))).skewness;
    const skew30 = sampleStats(sampleMeans(shape, 30, 20000, createRng(2))).skewness;
    expect(skew1).toBeGreaterThan(1);
    expect(Math.abs(skew30)).toBeLessThan(skew1 / Math.sqrt(30) * 1.5);
  });

  it("bins values", () => {
    expect(Array.from(histogram([0.05, 0.15, 0.16, 0.95, 1.2], 0, 1, 10))).toEqual([1, 2, 0, 0, 0, 0, 0, 0, 0, 1]);
  });
});
