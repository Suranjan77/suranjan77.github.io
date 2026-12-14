import { expect, test } from "vitest";
import { batchLoss, makeBatch, noiseLoss } from "./batch";

test("gradient signs can cancel at equal nonzero losses", () => {
  const balanced = makeBatch(0.5, 0, 1);
  const atZero = batchLoss(balanced, 0);
  expect(atZero.rows.map((r) => r.gradient)).toEqual([-2, 2]);
  expect(atZero.loss).toBe(1);
  expect(atZero.gradient).toBe(0);
  expect(batchLoss(balanced, 0.25).loss).toBeGreaterThan(atZero.loss);
  expect(noiseLoss({clean: 1, noise: 1, noisy: 2}, 0).gradient).toBe(-4);
});

test("three positive targets and one negative target favour their mean", () => {
  const batch = makeBatch(0.5, 0, 2);
  expect(batchLoss(batch, 0.5).gradient).toBe(0);
  expect(batchLoss(batch, 0.5).loss).toBeLessThan(batchLoss(batch, 1).loss);
  expect(makeBatch(0.5, 0, 0)).toEqual(makeBatch(0.5, 0, 0));
});
