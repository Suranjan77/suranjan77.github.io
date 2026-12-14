import { expect, it } from "vitest";
import { batchBins, sampleLaws } from "./experiment";

it("preserves probability and skips the gap at the generalized inverse", () => {
  const [triangular, , gap] = sampleLaws;
  expect(triangular.inverse(0.25)).toBe(0.5);
  expect(triangular.inverse(0.5)).toBeCloseTo(Math.sqrt(0.5));
  expect(1 - triangular.inverse(0.75)).toBeCloseTo(0.134, 3);
  expect(gap.inverse(0.5)).toBe(1);
  expect(gap.inverse(0.501)).toBeCloseTo(2.002);
  expect(gap.cdf(2) - gap.cdf(1)).toBe(0);
  expect(gap.cdf(3) - gap.cdf(0)).toBe(1);
});

it("bins a deterministic batch without inventing samples in the gap", () => {
  const { bins } = batchBins(sampleLaws[2], 512);
  expect(bins.reduce((a, b) => a + b)).toBe(512);
  expect(bins.slice(12, 24).every((n) => n === 0)).toBe(true);
  expect(batchBins(sampleLaws[2], 512).bins).toEqual(bins);
});

it("keeps a fresh cross-gap interval at the same probability as its u band", () => {
  const law = sampleLaws[2];
  const left = law.inverse(0.4);
  const right = law.inverse(0.65);
  expect(left).toBe(0.8);
  expect(right).toBeCloseTo(2.3);
  expect(law.cdf(right) - law.cdf(left)).toBeCloseTo(0.25);
  expect(law.density(1.5)).toBe(0);
  expect(law.density(4)).toBe(0);
});
