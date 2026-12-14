import { expect, it } from "vitest";
import { lossAt, predictLoss } from "./experiment";

it("accounts for the even curvature term and signed cubic remainder", () => {
  expect(predictLoss(1, 0.5, false)).toMatchObject({ linear: -2, second: -1.25, actual: -1.125, residual: 0.125 });
  expect(predictLoss(1, -0.5, false)).toMatchObject({ linear: -2, second: -1.25, actual: -1.375, residual: -0.125 });
  expect(predictLoss(0, 2, false)).toMatchObject({ linear: -6, second: -6, actual: 2 });
  expect(predictLoss(0, 1, false).residual * 8).toBe(predictLoss(0, 2, false).residual);
});

it("recovers a quadratic exactly", () => {
  const prediction = predictLoss(-0.4, 1.1, true);
  expect(prediction.second).toBeCloseTo(lossAt(0.7, true));
  expect(prediction.residual).toBe(0);
});

it("distinguishes predicted improvement from a true loss increase", () => {
  const result = predictLoss(-0.5, 2, false);
  expect(result.linear).toBeLessThan(result.start);
  expect(result.actual).toBeLessThan(result.start);
  const overshoot = predictLoss(0.5, 2, false);
  expect(overshoot.linear).toBeLessThan(overshoot.start);
  expect(overshoot.actual).toBeGreaterThan(overshoot.start);
});
