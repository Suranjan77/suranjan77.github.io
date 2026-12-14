import { expect, it } from "vitest";
import { likelihoodComparison } from "./experiment";
import { logLikelihood } from "./model";

it("shows how the outlier reverses preference when both models see it", () => {
  const unchanged = likelihoodComparison([-1, 0, 1], [0, 2], [0, 1]);
  const outlier = likelihoodComparison([-1, 0, 1, 5], [0, 2], [0, 1]);
  expect(unchanged.delta).toBeLessThan(0);
  expect(outlier.delta).toBeGreaterThan(0);
  expect(outlier.delta).toBeCloseTo(logLikelihood([-1, 0, 1, 5], 0, 2) - logLikelihood([-1, 0, 1, 5], 0, 1));
});

it("recovers the same optimum when the data are duplicated and handles identical data", () => {
  const xs = [-1, 0, 1];
  const original = likelihoodComparison(xs, [0, 1], [0, 1]);
  const duplicated = likelihoodComparison([...xs, ...xs], [0, 1], [0, 1]);
  expect(original.optimum.mu).toBe(0);
  expect(original.optimum.sigma ** 2).toBeCloseTo(2 / 3);
  expect(duplicated.optimum).toEqual(original.optimum);
  expect(duplicated.total).toBeCloseTo(original.total * 2);
  expect(likelihoodComparison([1, 1, 1], [1, 1], [0, 1]).optimum.sigma).toBe(0);
});
