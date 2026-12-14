import { expect, test } from "vitest";
import { optimalJudge, playerSnapshot, uniformDensity } from "./players";

test("with a flat judge the generator gets no location gradient despite missing a mode", () => {
  const run = playerSnapshot([-2, -2], [0, 0, 0]);
  expect(run.fake.every((x) => x < 0)).toBe(true);
  expect(run.gGrad).toEqual([0, 0]);
  expect(run.dGrad[1]).toBeLessThan(0);
  expect(optimalJudge(1, 3)).toBe(0.25);
});

test("both player gradients agree with fixed-batch finite differences", () => {
  const run = playerSnapshot([-2, 1], [0.1, 0.3, -0.4]);
  const a = playerSnapshot([-2, 1.0001], [0.1, 0.3, -0.4]);
  const b = playerSnapshot([-2, 0.9999], [0.1, 0.3, -0.4]);
  expect((a.gLoss - b.gLoss) / 0.0002).toBeCloseTo(run.gGrad[1], 6);
  const c = playerSnapshot([-2, 1], [0.1, 0.3, -0.3999]);
  const d = playerSnapshot([-2, 1], [0.1, 0.3, -0.4001]);
  expect((c.dLoss - d.dLoss) / 0.0002).toBeCloseTo(run.dGrad[2], 6);
});

test("the analytic discriminator identifies an uncovered right mode", () => {
  expect(optimalJudge(uniformDensity(2, [-2, 2]), uniformDensity(2, [-2, -2]))).toBe(1);
  expect(optimalJudge(uniformDensity(-2, [-2, 2]), uniformDensity(-2, [-2, -2]))).toBeCloseTo(1 / 3);
});
