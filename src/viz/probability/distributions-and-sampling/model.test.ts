import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import { BIN_COUNT, bandProbability, binIndex, binWidth, distributionIds, distributions, drawSample, WINDOW } from "./model";

describe("distributions and sampling", () => {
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

      it("has a CDF that rises from 0 to 1 and matches the density's area", () => {
        expect(d.cdf(-40)).toBeCloseTo(0, 6);
        expect(d.cdf(40)).toBeCloseTo(1, 6);
        let previous = -Infinity;
        for (let x = -5; x <= 5; x += 0.05) {
          expect(d.cdf(x)).toBeGreaterThanOrEqual(previous - 1e-12);
          previous = d.cdf(x);
        }
        let area = 0;
        const h = 0.0005;
        for (let x = -1; x < 1.5; x += h) area += d.pdf(x + h / 2) * h;
        expect(bandProbability(d, -1, 1.5)).toBeCloseTo(area, 3);
      });

      it("inverts the CDF", () => {
        for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) expect(d.cdf(d.quantile(u))).toBeCloseTo(u, 6);
      });

      it("produces samples whose histogram matches the band probabilities", () => {
        const rng = createRng(17);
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

  it("treats band edges in either order", () => {
    const d = distributions.normal;
    expect(bandProbability(d, 1, -1)).toBeCloseTo(bandProbability(d, -1, 1), 12);
    expect(bandProbability(d, -1, 1)).toBeCloseTo(0.6827, 3);
  });

  it("bins the window into equal-width bins", () => {
    expect(binIndex(WINDOW[0])).toBe(0);
    expect(binIndex(WINDOW[1] - 1e-9)).toBe(BIN_COUNT - 1);
    expect(binIndex(WINDOW[1] + 1)).toBe(-1);
    expect(binWidth() * BIN_COUNT).toBeCloseTo(WINDOW[1] - WINDOW[0], 12);
  });

  it("is reproducible for a seed", () => {
    const a = createRng(5);
    const b = createRng(5);
    for (let i = 0; i < 10; i++) expect(drawSample(distributions.bimodal, a).x).toBe(drawSample(distributions.bimodal, b).x);
  });
});
