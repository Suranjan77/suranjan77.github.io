import { expect, test } from "vitest";
import { twoPointPosterior } from "./posterior";

test("the midpoint has zero score but changes from minimum to maximum", () => {
  for (const sigma of [0.6, 2]) {
    expect(twoPointPosterior(0, sigma)).toMatchObject({mean: 0, score: 0, left: 0.5, right: 0.5});
    const d = twoPointPosterior(0.01, sigma).logDensity - twoPointPosterior(0, sigma).logDensity;
    expect(Math.sign(d)).toBe(sigma < 1 ? 1 : -1);
  }
});

test("conditional mean shift is noise variance times the log-density slope", () => {
  const p = twoPointPosterior(0.3, 0.6);
  expect(p.right).toBeGreaterThan(0.5);
  const finite = (twoPointPosterior(0.30001, 0.6).logDensity - twoPointPosterior(0.29999, 0.6).logDensity) / 0.00002;
  expect(p.score).toBeCloseTo(finite, 8);
  expect(0.3 + 0.6 ** 2 * p.score).toBeCloseTo(p.mean);
});
