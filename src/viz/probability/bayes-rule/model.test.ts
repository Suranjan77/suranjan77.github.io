import { describe, expect, it } from "vitest";
import { betaInterval, betaMean, betaPdf, expectedCounts, logGamma, posteriorNegative, posteriorPositive, updateBeta } from "./model";

describe("Bayes' rule for a diagnostic test", () => {
  const classic = { prevalence: 0.01, sensitivity: 0.9, specificity: 0.91 };

  it("gives the textbook answer: most positives are false when the condition is rare", () => {
    // 0.9·0.01 / (0.9·0.01 + 0.09·0.99) ≈ 0.0917
    expect(posteriorPositive(classic)).toBeCloseTo(0.009 / (0.009 + 0.0891), 10);
    expect(posteriorPositive(classic)).toBeLessThan(0.1);
  });

  it("returns the prior when the test is useless", () => {
    expect(posteriorPositive({ prevalence: 0.3, sensitivity: 0.6, specificity: 0.4 })).toBeCloseTo(0.3, 12);
  });

  it("is certain with a perfect test", () => {
    expect(posteriorPositive({ prevalence: 0.02, sensitivity: 1, specificity: 1 })).toBe(1);
    expect(posteriorNegative({ prevalence: 0.02, sensitivity: 1, specificity: 1 })).toBe(0);
  });

  it("splits a population into whole people who add up", () => {
    for (const setup of [classic, { prevalence: 0.137, sensitivity: 0.731, specificity: 0.952 }]) {
      const c = expectedCounts(setup, 1000);
      expect(c.truePositive + c.falseNegative + c.falsePositive + c.trueNegative).toBe(1000);
      expect(Object.values(c).every(Number.isInteger)).toBe(true);
    }
    const c = expectedCounts(classic, 1000);
    expect(c.truePositive).toBe(9);
    expect(c.falsePositive).toBe(89);
  });

  it("agrees with counting when the counts are exact", () => {
    const setup = { prevalence: 0.1, sensitivity: 0.8, specificity: 0.9 };
    const c = expectedCounts(setup, 1000);
    expect(c.truePositive / (c.truePositive + c.falsePositive)).toBeCloseTo(posteriorPositive(setup), 12);
  });
});

describe("Beta–binomial updating", () => {
  it("computes ln Γ accurately", () => {
    expect(logGamma(1)).toBeCloseTo(0, 12);
    expect(logGamma(5)).toBeCloseTo(Math.log(24), 12);
    expect(logGamma(0.5)).toBeCloseTo(Math.log(Math.sqrt(Math.PI)), 12);
  });

  it("has a density that integrates to one", () => {
    for (const [a, b] of [[1, 1], [2, 5], [12, 4], [0.7, 0.9]]) {
      let area = 0;
      const n = 20000;
      for (let i = 0; i < n; i++) area += betaPdf((i + 0.5) / n, a, b) / n;
      expect(area).toBeCloseTo(1, a < 1 || b < 1 ? 1 : 4);
    }
  });

  it("adds heads and tails to the prior's counts", () => {
    expect(updateBeta(2, 2, 7, 3)).toEqual({ alpha: 9, beta: 5 });
    expect(betaMean(9, 5)).toBeCloseTo(9 / 14, 12);
  });

  it("gives the same posterior whatever order the flips arrive in", () => {
    const a = updateBeta(...(Object.values(updateBeta(1, 1, 1, 0)) as [number, number]), 0, 1);
    const b = updateBeta(...(Object.values(updateBeta(1, 1, 0, 1)) as [number, number]), 1, 0);
    expect(a).toEqual(b);
  });

  it("narrows its credible interval as evidence accumulates", () => {
    const [lo1, hi1] = betaInterval(1 + 3, 1 + 2);
    const [lo2, hi2] = betaInterval(1 + 300, 1 + 200);
    expect(hi2 - lo2).toBeLessThan((hi1 - lo1) / 5);
    expect(lo2).toBeLessThan(0.6);
    expect(hi2).toBeGreaterThan(0.6);
  });
});
