import { describe, expect, it } from "vitest";
import { BASE, HIGH_PREVALENCE, POPULATION, Role, assignRoles, countedPosterior, expectedCounts, permutation, posteriorNegative, posteriorPositive, prevalenceAt, secondTest } from "./model";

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

describe("Plate II: the thousand", () => {
  it("counts 10 ill, 9 washed, 50 false alarms at 1%", () => {
    const c = expectedCounts(BASE, POPULATION);
    expect(c).toEqual({ truePositive: 9, falseNegative: 1, falsePositive: 50, trueNegative: 940 });
    expect(c.truePositive + c.falsePositive).toBe(59);
    expect(countedPosterior(c)).toBeCloseTo(9 / 59, 12);
    expect(Math.abs(countedPosterior(c) - posteriorPositive(BASE))).toBeLessThan(0.002);
  });

  it("counts 180 of 220 positives ill at 20%", () => {
    const c = expectedCounts({ ...BASE, prevalence: HIGH_PREVALENCE }, POPULATION);
    expect(c.truePositive).toBe(180);
    expect(c.falsePositive).toBe(40);
    expect(Math.round(countedPosterior(c) * 100)).toBe(82);
  });

  it("raises the prevalence only between IV and V, and holds it at V", () => {
    expect(prevalenceAt(0)).toBe(0.01);
    expect(prevalenceAt(0.6)).toBe(0.01);
    expect(prevalenceAt(0.7)).toBeCloseTo(0.105, 12);
    expect(prevalenceAt(0.8)).toBeCloseTo(0.2, 12);
    expect(prevalenceAt(0.85)).toBe(0.2);
    expect(prevalenceAt(1)).toBe(0.01);
    for (let p = 0.6; p < 0.8; p += 0.01) expect(prevalenceAt(p + 0.01)).toBeGreaterThanOrEqual(prevalenceAt(p));
  });

  it("assigns every square one role, matching the counts", () => {
    const c = expectedCounts(BASE, POPULATION);
    const roles = assignRoles(c);
    const tally = [0, 0, 0, 0];
    roles.forEach((r) => tally[r]++);
    expect(tally).toEqual([c.truePositive, c.falseNegative, c.falsePositive, c.trueNegative]);
  });

  it("keeps the ill squares in place as the prevalence rises", () => {
    const low = assignRoles(expectedCounts(BASE, POPULATION));
    const high = assignRoles(expectedCounts({ ...BASE, prevalence: HIGH_PREVALENCE }, POPULATION));
    const ill = (r: number) => r === Role.TruePositive || r === Role.FalseNegative;
    low.forEach((r, i) => {
      if (ill(r)) expect(ill(high[i])).toBe(true);
    });
  });

  it("is a permutation", () => {
    const p = permutation(50, 3);
    expect([...p].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
    expect(permutation(50, 3)).toEqual(p);
  });

  it("tests the 59 positives again: 8 of 11 ill", () => {
    const second = secondTest(expectedCounts(BASE, POPULATION));
    expect(second.truePositive + second.falseNegative + second.falsePositive + second.trueNegative).toBe(59);
    expect(second.truePositive).toBe(8);
    expect(second.falsePositive).toBe(3);
    expect(Math.round(countedPosterior(second) * 100)).toBe(73);
  });
});
