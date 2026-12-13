import { describe, expect, it } from "vitest";
import { normalPdf } from "@/viz/kit/math/stats";
import {
  TRUE_MU, TRUE_SIGMA, averageNll, gradient, logDensity, logLikelihood, makeData, mle, nllGrid,
} from "./model";

const xs = makeData(18, 3); // the plate's fixture: 18 honest heaps, no stray sack

describe("maximum likelihood for a Gaussian", () => {
  it("agrees with the normal density", () => {
    expect(Math.exp(logDensity(0.4, 1, 0.8))).toBeCloseTo(normalPdf(0.4, 1, 0.8), 12);
    // At the mean the quadratic term drops out: the density is 1/(σ√2π).
    expect(logDensity(TRUE_MU, TRUE_MU, TRUE_SIGMA)).toBeCloseTo(
      Math.log(1 / Math.sqrt(2 * Math.PI * TRUE_SIGMA ** 2)), 12);
  });

  it("prices a zero or negative spread as impossible, not as NaN", () => {
    expect(logDensity(1, 1, 0)).toBe(-Infinity);
    expect(logDensity(1, 1, -0.5)).toBe(-Infinity);
    expect(logLikelihood(xs, 1, 0)).toBe(-Infinity);
  });

  it("finds the parameters that beat every other point on a grid", () => {
    const best = mle(xs);
    const bestNll = averageNll(xs, best.mu, best.sigma);
    for (let mu = -1; mu <= 3; mu += 0.05) {
      for (let sigma = 0.2; sigma <= 2.5; sigma += 0.05) expect(averageNll(xs, mu, sigma)).toBeGreaterThanOrEqual(bestNll - 1e-12);
    }
  });

  it("has zero gradient at the MLE and matches finite differences elsewhere", () => {
    const best = mle(xs);
    const [gm, gs] = gradient(xs, best.mu, best.sigma);
    expect(gm).toBeCloseTo(0, 10);
    expect(gs).toBeCloseTo(0, 10);
    const h = 1e-6;
    const [mu, sigma] = [0.2, 1.4];
    const [g1, g2] = gradient(xs, mu, sigma);
    expect(g1).toBeCloseTo((averageNll(xs, mu + h, sigma) - averageNll(xs, mu - h, sigma)) / (2 * h), 6);
    expect(g2).toBeCloseTo((averageNll(xs, mu, sigma + h) - averageNll(xs, mu, sigma - h)) / (2 * h), 6);
  });

  it("reaches ½ ln(2πe σ̂²) at the optimum: the Gaussian's entropy", () => {
    const best = mle(xs);
    expect(averageNll(xs, best.mu, best.sigma)).toBeCloseTo(0.5 * Math.log(2 * Math.PI * Math.E * best.sigma ** 2), 12);
  });

  it("is pulled by an outlier", () => {
    const clean = mle(makeData(18, 3));
    const dirty = mle(makeData(18, 3, true));
    expect(dirty.mu).toBeGreaterThan(clean.mu);
    expect(dirty.sigma).toBeGreaterThan(clean.sigma);
  });

  it("follows gradient descent to the MLE", () => {
    let mu = -0.5;
    let sigma = 2;
    for (let k = 0; k < 400; k++) {
      const [gm, gs] = gradient(xs, mu, sigma);
      mu -= 0.2 * gm;
      sigma = Math.max(0.1, sigma - 0.2 * gs);
    }
    const best = mle(xs);
    expect(mu).toBeCloseTo(best.mu, 4);
    expect(sigma).toBeCloseTo(best.sigma, 4);
  });

  it("builds a grid with its minimum near the MLE", () => {
    const g = nllGrid(xs, [-1, 3], [0.2, 2.5], 40, 30);
    expect(g.min).toBeGreaterThanOrEqual(averageNll(xs, mle(xs).mu, mle(xs).sigma) - 1e-12);
    expect(g.values.length).toBe(1200);
  });
});

describe("the fixture is the plate's fixture", () => {
  it("makeData(18, 3) is 18 honest heaps, and the outlier adds exactly one", () => {
    expect(xs).toHaveLength(18);
    const mean = xs.reduce((a, b) => a + b, 0) / 18;
    expect(mean).toBeGreaterThan(-0.5);
    expect(mean).toBeLessThan(2.5);
    const withSack = makeData(18, 3, true);
    expect(withSack).toHaveLength(19);
    expect(withSack[18]).toBe(4.6);
    for (let i = 0; i < 18; i++) expect(withSack[i]).toBe(xs[i]); // seeded, same order
  });
});