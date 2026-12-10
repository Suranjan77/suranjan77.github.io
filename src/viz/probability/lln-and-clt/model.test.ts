import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import { PARENTS, PILE_N, meansPile, moments, nAt, oneDraw, parentOf, presetIds, sampleMeans, sampleStats, sampler, shapeFrom, shapePresets } from "./model";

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
});

describe("Plate III: the pile of means", () => {
  it("averages 1, 2, 5, then 30 draws per grain", () => {
    expect([0, 1, 2, 3, 4, 5].map(nAt)).toEqual([0, 1, 2, 5, 30, 30]);
    expect(meansPile("skewed", 0).length).toBe(0);
  });

  it("piles 1,500 means that centre on μ and spread like σ/√n", () => {
    for (const id of PARENTS) {
      const parent = parentOf(id);
      for (const n of [1, 5, 30]) {
        const pile = meansPile(id, n);
        expect(pile.length).toBe(PILE_N);
        const s = sampleStats(pile);
        expect(Math.abs(s.mean - parent.mean)).toBeLessThan((4 * parent.sd) / Math.sqrt(n * PILE_N) + 1e-9);
        expect(s.sd / (parent.sd / Math.sqrt(n))).toBeGreaterThan(0.9);
        expect(s.sd / (parent.sd / Math.sqrt(n))).toBeLessThan(1.1);
      }
    }
  });

  it("loses the exponential's lean as n grows", () => {
    const skew1 = sampleStats(meansPile("skewed", 1)).skewness;
    const skew30 = sampleStats(meansPile("skewed", 30)).skewness;
    expect(skew1).toBeGreaterThan(1);
    expect(Math.abs(skew30)).toBeLessThan(0.5);
  });

  it("is seeded: the same pile every time", () => {
    expect(meansPile("bimodal", 5)).toEqual(meansPile("bimodal", 5));
  });

  it("draws one sample of n with its balance point", () => {
    const d = oneDraw("uniform", 5);
    expect(d.xs.length).toBe(5);
    expect(d.mean).toBeCloseTo(d.xs.reduce((a, b) => a + b, 0) / 5, 12);
  });

  it("gives the exponential parent μ ≈ 0.19 and σ ≈ 0.18, and the spike almost no spread", () => {
    const e = parentOf("skewed");
    expect(e.mean).toBeCloseTo(0.194, 2);
    expect(e.sd).toBeCloseTo(0.182, 2);
    expect(parentOf("spike").sd).toBeLessThan(0.01);
  });
});
