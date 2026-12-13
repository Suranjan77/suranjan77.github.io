import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import {
  GRAIN_IDS,
  SACK_COUNT,
  SCOOP_COUNTS,
  TALLY_COLS,
  moments,
  oneSack,
  parentOf,
  sackWeights,
  sampleMeans,
  sampleStats,
  sampler,
  shapeFrom,
  grainSpecs,
  tallyBins,
} from "./model";

describe("lln-and-clt model: parents and moments", () => {
  it("computes exact moments for the level (uniform) grain", () => {
    const m = moments(shapeFrom(() => 1));
    expect(m.mean).toBeCloseTo(0.5, 12);
    expect(m.variance).toBeCloseTo(1 / 12, 12);
    expect(m.sd).toBeCloseTo(Math.sqrt(1 / 12), 12);
  });

  it("pins the four parents: exponential ≈ (0.19, 0.18) and spike narrow but finite", () => {
    const exp = parentOf("skewed");
    expect(exp.mean).toBeCloseTo(0.1936, 3);
    expect(exp.sd).toBeCloseTo(0.1821, 3);
    expect(exp.sd / Math.sqrt(30)).toBeCloseTo(0.0333, 3);

    const bi = parentOf("bimodal");
    expect(bi.mean).toBeCloseTo(0.4811, 3);
    expect(bi.sd).toBeCloseTo(0.2865, 3);

    const sp = parentOf("spike");
    expect(sp.mean).toBeCloseTo(0.578125, 6);
    expect(sp.sd).toBeGreaterThan(0);
    expect(sp.sd).toBeLessThan(0.01);
  });

  it("samples match each parent's moments", () => {
    for (const id of GRAIN_IDS) {
      const shape = shapeFrom(grainSpecs[id].f);
      const draw = sampler(shape);
      const rng = createRng(3);
      const xs = Float64Array.from({ length: 40000 }, () => draw(rng));
      const s = sampleStats(xs);
      const m = moments(shape);
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd).toBeCloseTo(m.sd, 2);
    }
  });
});

describe("lln-and-clt model: sacks and chalk wall tally", () => {
  it("pins the four scoop detents and returns empty sacks when n <= 0", () => {
    expect([...SCOOP_COUNTS]).toEqual([1, 2, 5, 30]);
    expect(sackWeights("skewed", 0)).toHaveLength(0);
  });

  it("weighs 1,500 seeded sacks per setting that centre on μ and narrow like σ/√n", () => {
    for (const id of GRAIN_IDS) {
      const parent = parentOf(id);
      for (const n of SCOOP_COUNTS) {
        const sacks = sackWeights(id, n);
        expect(sacks).toHaveLength(SACK_COUNT);
        const s = sampleStats(sacks);
        expect(Math.abs(s.mean - parent.mean)).toBeLessThan(
          (4 * parent.sd) / Math.sqrt(n * SACK_COUNT) + 1e-9,
        );
        const ratio = s.sd / (parent.sd / Math.sqrt(n));
        expect(ratio).toBeGreaterThan(0.94);
        expect(ratio).toBeLessThan(1.06);
      }
    }
  });

  it("drops the exponential's left cliff by n = 2 and loses skewness by n = 30", () => {
    const t1 = tallyBins(sackWeights("skewed", 1));
    const t2 = tallyBins(sackWeights("skewed", 2));
    expect(t1.counts).toHaveLength(TALLY_COLS);
    expect(t1.peakCol).toBe(0);
    expect(t1.counts[0]).toBe(132);
    expect(t2.peakCol).toBe(4);
    expect(t2.counts[0]).toBe(24);

    const skew1 = sampleStats(sackWeights("skewed", 1)).skewness;
    const skew30 = sampleStats(sackWeights("skewed", 30)).skewness;
    expect(skew1).toBeGreaterThan(1.4);
    expect(Math.abs(skew30)).toBeLessThan(0.2);
  });

  it("is deterministic for a given grain and scoop count", () => {
    expect(sackWeights("bimodal", 5)).toEqual(sackWeights("bimodal", 5));
    const d = oneSack("uniform", 5);
    expect(d.scoops).toHaveLength(5);
    expect(d.weight).toBeCloseTo(d.scoops.reduce((a, b) => a + b, 0) / 5, 12);
  });

  it("shrinks sample-mean spread like σ/√n across powers of four", () => {
    const shape = shapeFrom(grainSpecs.bimodal.f);
    const m = moments(shape);
    for (const n of [1, 4, 16, 64]) {
      const s = sampleStats(sampleMeans(shape, n, 6000, createRng(n)));
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeGreaterThan(0.95);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeLessThan(1.05);
    }
  });
});
