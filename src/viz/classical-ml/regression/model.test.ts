import { describe, expect, it } from "vitest";
import type { Vec2 } from "@/viz/kit/math/vec";
import {
  accuracy,
  crossEntropy,
  crossEntropyGradient,
  descendLinear,
  descendLogistic,
  fitLogistic,
  labelOf,
  leastSquares,
  logit,
  makeClassData,
  makeLinearData,
  mseGradient,
  probability,
  rSquared,
  sigmoid,
  softplus,
  sse,
} from "./model";

describe("linear regression", () => {
  const points = makeLinearData(9, 4);

  it("recovers an exact line with zero error", () => {
    const exact: Vec2[] = [-2, -1, 0, 1, 2].map((x) => [x, 0.5 * x - 1]);
    const fit = leastSquares(exact);
    expect(fit.slope).toBeCloseTo(0.5, 12);
    expect(fit.intercept).toBeCloseTo(-1, 12);
    expect(sse(exact, fit)).toBeCloseTo(0, 20);
    expect(rSquared(exact, fit)).toBeCloseTo(1, 12);
  });

  it("matches a textbook fit", () => {
    // (0,1), (1,3), (2,2), (3,5): slope 1.1, intercept 1.1, SSE 2.7.
    const fit = leastSquares([[0, 1], [1, 3], [2, 2], [3, 5]]);
    expect(fit.slope).toBeCloseTo(1.1, 12);
    expect(fit.intercept).toBeCloseTo(1.1, 12);
    expect(sse([[0, 1], [1, 3], [2, 2], [3, 5]], fit)).toBeCloseTo(2.7, 12);
  });

  it("has the smallest total square area of any line", () => {
    const best = leastSquares(points);
    const bestArea = sse(points, best);
    for (let slope = -1; slope <= 2; slope += 0.05) {
      for (let intercept = -1.5; intercept <= 1.5; intercept += 0.05) {
        expect(sse(points, { slope, intercept })).toBeGreaterThanOrEqual(bestArea - 1e-12);
      }
    }
  });

  it("passes through the mean point, and its residuals sum to zero", () => {
    const best = leastSquares(points);
    const mx = points.reduce((a, [x]) => a + x, 0) / points.length;
    const my = points.reduce((a, [, y]) => a + y, 0) / points.length;
    expect(best.slope * mx + best.intercept).toBeCloseTo(my, 12);
    const [gs, gi] = mseGradient(points, best);
    expect(gs).toBeCloseTo(0, 12);
    expect(gi).toBeCloseTo(0, 12);
  });

  it("has a gradient that matches finite differences", () => {
    const line = { slope: -0.3, intercept: 0.9 };
    const h = 1e-6;
    const mse = (s: number, i: number) => sse(points, { slope: s, intercept: i }) / points.length;
    const [gs, gi] = mseGradient(points, line);
    expect(gs).toBeCloseTo((mse(line.slope + h, line.intercept) - mse(line.slope - h, line.intercept)) / (2 * h), 6);
    expect(gi).toBeCloseTo((mse(line.slope, line.intercept + h) - mse(line.slope, line.intercept - h)) / (2 * h), 6);
  });

  it("reaches the closed form by gradient descent", () => {
    const best = leastSquares(points);
    const walked = descendLinear(points, { slope: -1, intercept: 1.5 }, 0.1, 600);
    expect(walked.slope).toBeCloseTo(best.slope, 6);
    expect(walked.intercept).toBeCloseTo(best.intercept, 6);
  });

  it("is dragged a long way by one outlier", () => {
    const clean = leastSquares(points);
    const dirty = leastSquares([...points, [2.2, -2.5]]);
    expect(clean.slope - dirty.slope).toBeGreaterThan(0.2);
  });

  it("puts R² between 0 and 1 for the least-squares line", () => {
    const r2 = rSquared(points, leastSquares(points));
    expect(r2).toBeGreaterThan(0);
    expect(r2).toBeLessThanOrEqual(1);
  });

  it("handles every x being equal", () => {
    const fit = leastSquares([[1, 0], [1, 2]]);
    expect(fit).toEqual({ slope: 0, intercept: 1 });
  });

  it("builds reproducible data inside the plane", () => {
    expect(makeLinearData(9, 4)).toEqual(points);
    for (const [x, y] of points) {
      expect(Math.abs(x)).toBeLessThanOrEqual(2.7);
      expect(Math.abs(y)).toBeLessThanOrEqual(2.7);
    }
  });
});

describe("logistic regression", () => {
  const points = makeClassData(14, 2);

  it("has a sigmoid that is symmetric, centred and stable", () => {
    expect(sigmoid(0)).toBe(0.5);
    for (const z of [-3, -0.4, 0.7, 5]) expect(sigmoid(-z)).toBeCloseTo(1 - sigmoid(z), 14);
    expect(sigmoid(800)).toBe(1);
    expect(sigmoid(-800)).toBe(0);
    expect(logit(sigmoid(1.7))).toBeCloseTo(1.7, 12);
    expect(softplus(-800)).toBe(0);
    expect(softplus(800)).toBe(800);
  });

  it("costs ln 2 per point for a model that always says one half", () => {
    expect(crossEntropy(points, { w: [0, 0], b: 0 })).toBeCloseTo(Math.LN2, 14);
  });

  it("matches the textbook cross-entropy for one point", () => {
    const c = { w: [1, 0] as Vec2, b: 0 };
    const pts: Vec2[] = [[0.5, 0], [2, 0]];
    // Index 0 is class 0, index 1 is class 1.
    const expected = -(Math.log(1 - sigmoid(0.5)) + Math.log(sigmoid(2))) / 2;
    expect(crossEntropy(pts, c)).toBeCloseTo(expected, 12);
  });

  it("has a gradient that matches finite differences", () => {
    const c = { w: [0.4, -0.7] as Vec2, b: 0.3 };
    const lambda = 0.05;
    const h = 1e-6;
    const f = (w1: number, w2: number, b: number) => crossEntropy(points, { w: [w1, w2], b }, lambda);
    const [g1, g2, gb] = crossEntropyGradient(points, c, lambda);
    expect(g1).toBeCloseTo((f(0.4 + h, -0.7, 0.3) - f(0.4 - h, -0.7, 0.3)) / (2 * h), 6);
    expect(g2).toBeCloseTo((f(0.4, -0.7 + h, 0.3) - f(0.4, -0.7 - h, 0.3)) / (2 * h), 6);
    expect(gb).toBeCloseTo((f(0.4, -0.7, 0.3 + h) - f(0.4, -0.7, 0.3 - h)) / (2 * h), 6);
  });

  it("fits a minimum with zero gradient that beats nearby classifiers", () => {
    const lambda = 0.02;
    const best = fitLogistic(points, lambda);
    const g = crossEntropyGradient(points, best, lambda);
    for (const v of g) expect(v).toBeCloseTo(0, 9);
    const loss = crossEntropy(points, best, lambda);
    for (const [d1, d2, db] of [[0.1, 0, 0], [0, -0.1, 0], [0, 0, 0.1], [-0.05, 0.05, -0.05]]) {
      expect(crossEntropy(points, { w: [best.w[0] + d1, best.w[1] + d2], b: best.b + db }, lambda)).toBeGreaterThan(loss);
    }
    expect(accuracy(points, best)).toBeGreaterThanOrEqual(0.7);
  });

  it("agrees with gradient descent", () => {
    const best = fitLogistic(points, 0.02);
    const walked = descendLogistic(points, { w: [0, 0], b: 0 }, 1, 4000, 0.02);
    expect(walked.w[0]).toBeCloseTo(best.w[0], 4);
    expect(walked.w[1]).toBeCloseTo(best.w[1], 4);
    expect(walked.b).toBeCloseTo(best.b, 4);
  });

  it("keeps the weights finite on separable data, thanks to the penalty", () => {
    const separable: Vec2[] = [[-2, -1], [-1.5, -2], [-1, -1.2], [1, 1.2], [1.5, 2], [2, 1]];
    const best = fitLogistic(separable, 0.01);
    expect(accuracy(separable, best)).toBe(1);
    expect(Math.hypot(...best.w)).toBeLessThan(50);
    expect(Number.isFinite(best.b)).toBe(true);
  });

  it("labels the first half 0 and the second half 1", () => {
    expect([0, 6, 7, 13].map((i) => labelOf(i, 14))).toEqual([0, 0, 1, 1]);
    expect(probability({ w: [1, 1], b: 0 }, [0, 0])).toBe(0.5);
  });
});
