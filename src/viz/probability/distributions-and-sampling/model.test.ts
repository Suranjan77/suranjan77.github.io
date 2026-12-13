import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import {
  BIN_COUNT,
  DEFAULT_SEED,
  EXPONENTIAL_RATE,
  INSET_US,
  PILE_N,
  WINDOW,
  bandProbability,
  binIndex,
  binWidth,
  distributionIds,
  distributions,
  drawGrains,
  drawSample,
  drawSamples,
  peakDensity,
  pileCounts,
} from "./model";

describe("distributions and sampling model", () => {
  it("exposes exactly the three boards in the design", () => {
    expect(distributionIds).toEqual(["normal", "exponential", "bimodal"]);
  });

  for (const id of distributionIds) {
    const d = distributions[id];

    describe(d.label, () => {
      it("has a density that integrates to (almost) one on the window", () => {
        let area = 0;
        const h = 0.0005;
        for (let x = WINDOW[0]; x < WINDOW[1]; x += h) area += d.pdf(x + h / 2) * h;
        expect(area).toBeGreaterThan(0.99);
        expect(area).toBeLessThanOrEqual(1.0001);
      });

      it("has a monotone CDF rising from 0 to 1 and matching the density area", () => {
        expect(d.cdf(-40)).toBeCloseTo(0, 6);
        expect(d.cdf(40)).toBeCloseTo(1, 6);
        let prev = -Infinity;
        for (let x = -5; x <= 5; x += 0.05) {
          expect(d.cdf(x)).toBeGreaterThanOrEqual(prev - 1e-12);
          prev = d.cdf(x);
        }
        let area = 0;
        const h = 0.0005;
        for (let x = -1; x < 1.5; x += h) area += d.pdf(x + h / 2) * h;
        expect(bandProbability(d, -1, 1.5)).toBeCloseTo(area, 3);
      });

      it("inverts the CDF by bisection", () => {
        for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
          expect(d.cdf(d.quantile(u))).toBeCloseTo(u, 6);
        }
      });

      it("produces inverse-CDF samples matching band probabilities", () => {
        const rng = createRng(DEFAULT_SEED);
        const n = 20000;
        let inside = 0;
        for (let i = 0; i < n; i++) {
          const { x } = drawSample(d, rng);
          if (x >= -0.5 && x <= 1) inside++;
        }
        expect(inside / n).toBeCloseTo(bandProbability(d, -0.5, 1), 1);
      });
    });
  }

  it("treats band edges in either order and matches the standard normal ±1 band", () => {
    const d = distributions.normal;
    expect(bandProbability(d, 1, -1)).toBeCloseTo(bandProbability(d, -1, 1), 12);
    expect(bandProbability(d, -1, 1)).toBeCloseTo(0.6827, 3);
  });

  it("bins the bounded window [-4, 4] into 40 equal bins of width 0.2", () => {
    expect(WINDOW).toEqual([-4, 4]);
    expect(BIN_COUNT).toBe(40);
    expect(binWidth()).toBeCloseTo(0.2, 12);
    expect(binIndex(WINDOW[0])).toBe(0);
    expect(binIndex(WINDOW[1] - 1e-9)).toBe(BIN_COUNT - 1);
    expect(binIndex(WINDOW[0] - 0.01)).toBe(-1);
    expect(binIndex(WINDOW[1])).toBe(-1);
  });

  it("clips landings outside the window when counting the pile", () => {
    const counts = pileCounts([WINDOW[0], WINDOW[0], 0, WINDOW[1] - 1e-9, WINDOW[1], 5, -5]);
    expect(counts).toHaveLength(BIN_COUNT);
    expect(counts[0]).toBe(2);
    expect(counts[20]).toBe(1);
    expect(counts[BIN_COUNT - 1]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(4);
  });

  it("is reproducible for a seed: drawSamples and drawGrains agree", () => {
    const a = drawSamples(distributions.normal, 60, 11);
    const b = drawSamples(distributions.normal, 60, 11);
    const c = drawSamples(distributions.normal, 60, 12);
    const grains = drawGrains(distributions.normal, 60, 11);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(grains.map((g) => g.x)).toEqual(a);
  });

  it("pins the seeded 2,000-grain piles and peak densities", () => {
    expect(PILE_N).toBe(2000);
    const normCounts = pileCounts(drawSamples(distributions.normal, PILE_N, DEFAULT_SEED));
    expect(Math.max(...normCounts)).toBe(170);
    expect(normCounts[20]).toBe(170);
    expect(peakDensity(distributions.normal)).toBeCloseTo(0.398942, 5);

    const expCounts = pileCounts(drawSamples(distributions.exponential, PILE_N, DEFAULT_SEED));
    expect(expCounts[0]).toBe(657);
    expect(expCounts[BIN_COUNT - 1]).toBe(0);
    expect(distributions.exponential.pdf(WINDOW[0])).toBeCloseTo(EXPONENTIAL_RATE, 12);
    expect(distributions.exponential.cdf(WINDOW[0] + Math.LN2 / EXPONENTIAL_RATE)).toBeCloseTo(0.5, 9);
    expect(peakDensity(distributions.exponential)).toBeCloseTo(2, 6);

    const biCounts = pileCounts(drawSamples(distributions.bimodal, PILE_N, DEFAULT_SEED));
    expect(biCounts[12]).toBe(96);
    expect(biCounts[18]).toBe(24);
    expect(biCounts[19]).toBe(24);
    expect(biCounts[26]).toBe(112);
    expect(peakDensity(distributions.bimodal)).toBeCloseTo(0.299207, 5);
  });

  it("gives five equally spaced inset drops that produce unequal landings on the bimodal board", () => {
    expect(INSET_US).toEqual([0.1, 0.3, 0.5, 0.7, 0.9]);
    const lands = INSET_US.map((u) => distributions.bimodal.quantile(u));
    expect(lands[0]).toBeCloseTo(-1.9711, 3);
    expect(lands[1]).toBeCloseTo(-1.2321, 3);
    expect(lands[2]).toBeCloseTo(0.4263, 3);
    expect(lands[3]).toBeCloseTo(1.2, 3);
    expect(lands[4]).toBeCloseTo(1.9739, 3);
    const flatGap = lands[2] - lands[1];
    const steepGap = lands[1] - lands[0];
    expect(flatGap).toBeCloseTo(1.6584, 3);
    expect(steepGap).toBeCloseTo(0.739, 3);
    expect(flatGap).toBeGreaterThan(2 * steepGap);
  });
});
