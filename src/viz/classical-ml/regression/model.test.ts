import { describe, expect, it } from "vitest";
import type { Vec2 } from "@/viz/kit/math/vec";
import {
  BENCH_ROUNDS,
  COUNTING_FIT,
  LAMBDA,
  LINEAR_GD_RATE,
  SHELF_BASKETS,
  accuracy,
  crossEntropy,
  crossEntropyGradient,
  descendLinear,
  descendLogistic,
  fitLine,
  gdStep,
  knobsFromLine,
  labelOf,
  lineFromKnobs,
  logisticFit,
  logit,
  makeLinearData,
  meanPoint,
  mseGradient,
  probability,
  rSquared,
  sigmoid,
  softplus,
  squaredError,
  surprise,
  withOutlier,
} from "./model";

describe("linear regression", () => {
  const points = makeLinearData(9, 4);

  it("recovers an exact line with zero error", () => {
    const exact: Vec2[] = [-2, -1, 0, 1, 2].map((x) => [x, 0.5 * x - 1]);
    const fit = fitLine(exact);
    expect(fit.slope).toBeCloseTo(0.5, 12);
    expect(fit.intercept).toBeCloseTo(-1, 12);
    expect(squaredError(exact, fit)).toBeCloseTo(0, 20);
    expect(rSquared(exact, fit)).toBeCloseTo(1, 12);
  });

  it("matches a textbook fit", () => {
    // (0,1), (1,3), (2,2), (3,5): slope 1.1, intercept 1.1, SSE 2.7.
    const pts: Vec2[] = [[0, 1], [1, 3], [2, 2], [3, 5]];
    const fit = fitLine(pts);
    expect(fit.slope).toBeCloseTo(1.1, 12);
    expect(fit.intercept).toBeCloseTo(1.1, 12);
    expect(squaredError(pts, fit)).toBeCloseTo(2.7, 12);
  });

  it("has the smallest total square area of any line", () => {
    const best = fitLine(BENCH_ROUNDS);
    const bestArea = squaredError(BENCH_ROUNDS, best);
    for (let slope = -0.5; slope <= 1.0; slope += 0.05) {
      for (let intercept = -0.5; intercept <= 2.5; intercept += 0.1) {
        expect(squaredError(BENCH_ROUNDS, { slope, intercept })).toBeGreaterThanOrEqual(bestArea - 1e-12);
      }
    }
  });

  it("passes through the mean point, and its residuals sum to zero", () => {
    const best = fitLine(BENCH_ROUNDS);
    const [mx, my] = meanPoint(BENCH_ROUNDS);
    expect(best.slope * mx + best.intercept).toBeCloseTo(my, 12);
    const [gs, gi] = mseGradient(BENCH_ROUNDS, best);
    expect(gs).toBeCloseTo(0, 12);
    expect(gi).toBeCloseTo(0, 12);
  });

  it("has a gradient that matches finite differences", () => {
    const line = { slope: -0.3, intercept: 0.9 };
    const h = 1e-6;
    const mse = (s: number, i: number) => squaredError(points, { slope: s, intercept: i }) / points.length;
    const [gs, gi] = mseGradient(points, line);
    expect(gs).toBeCloseTo((mse(line.slope + h, line.intercept) - mse(line.slope - h, line.intercept)) / (2 * h), 6);
    expect(gi).toBeCloseTo((mse(line.slope, line.intercept + h) - mse(line.slope, line.intercept - h)) / (2 * h), 6);
  });

  it("reaches the closed form within 1e-6 by fixed-step gradient descent", () => {
    const best = fitLine(BENCH_ROUNDS);
    const start = { slope: -0.1, intercept: 2.8 };
    const one = gdStep(BENCH_ROUNDS, start, LINEAR_GD_RATE);
    expect(squaredError(BENCH_ROUNDS, one)).toBeLessThan(squaredError(BENCH_ROUNDS, start));
    const walked = descendLinear(BENCH_ROUNDS, start, LINEAR_GD_RATE, 4000);
    expect(walked.slope).toBeCloseTo(best.slope, 6);
    expect(walked.intercept).toBeCloseTo(best.intercept, 6);
  });

  it("is dragged a long way when the highlighted round moves far from the line", () => {
    const clean = fitLine(BENCH_ROUNDS);
    const pulled = fitLine(withOutlier(BENCH_ROUNDS, [10.2, 0.5]));
    expect(clean.slope - pulled.slope).toBeGreaterThan(0.15);
  });

  it("round-trips a line through its two knob positions", () => {
    const line = { slope: 0.34, intercept: 0.72 };
    const [left, right] = knobsFromLine(line, 0.6, 11.4);
    const back = lineFromKnobs(left, right);
    expect(back.slope).toBeCloseTo(line.slope, 12);
    expect(back.intercept).toBeCloseTo(line.intercept, 12);
  });

  it("handles every x being equal", () => {
    expect(fitLine([[1, 0], [1, 2]])).toEqual({ slope: 0, intercept: 1 });
  });
});

describe("logistic regression", () => {
  it("has a sigmoid that is symmetric, centred at 0.5, and stable", () => {
    expect(sigmoid(0)).toBe(0.5);
    for (const z of [-3, -0.4, 0.7, 5]) expect(sigmoid(-z)).toBeCloseTo(1 - sigmoid(z), 14);
    expect(sigmoid(800)).toBe(1);
    expect(sigmoid(-800)).toBe(0);
    expect(logit(sigmoid(1.7))).toBeCloseTo(1.7, 12);
    expect(softplus(-800)).toBe(0);
    expect(softplus(800)).toBe(800);
  });

  it("charges a confident mistake many times more surprise than a hesitant one", () => {
    const c = { w: [1, 0] as Vec2, b: 0 };
    const hesitant = surprise(c, [0.2, 0], 0); // p(class 0) ≈ 0.45
    const confident = surprise(c, [5.0, 0], 0); // p(class 0) ≈ 0.0067
    expect(confident).toBeGreaterThan(hesitant * 5);
    expect(confident).toBeCloseTo(-Math.log(1 - sigmoid(5.0)), 10);
  });

  it("costs ln 2 per basket for a model that always says one half", () => {
    expect(crossEntropy(SHELF_BASKETS, { w: [0, 0], b: 0 })).toBeCloseTo(Math.LN2, 14);
  });

  it("has a gradient that matches finite differences", () => {
    const c = { w: [0.4, -0.7] as Vec2, b: 0.3 };
    const h = 1e-6;
    const f = (w1: number, w2: number, b: number) => crossEntropy(SHELF_BASKETS, { w: [w1, w2], b }, 0.05);
    const [g1, g2, gb] = crossEntropyGradient(SHELF_BASKETS, c, 0.05);
    expect(g1).toBeCloseTo((f(0.4 + h, -0.7, 0.3) - f(0.4 - h, -0.7, 0.3)) / (2 * h), 6);
    expect(g2).toBeCloseTo((f(0.4, -0.7 + h, 0.3) - f(0.4, -0.7 - h, 0.3)) / (2 * h), 6);
    expect(gb).toBeCloseTo((f(0.4, -0.7, 0.3 + h) - f(0.4, -0.7, 0.3 - h)) / (2 * h), 6);
  });

  it("fits a regularised minimum (λ = 0.01) that beats nearby classifiers and the counting fit", () => {
    const best = logisticFit(SHELF_BASKETS, LAMBDA);
    const g = crossEntropyGradient(SHELF_BASKETS, best, LAMBDA);
    for (const v of g) expect(v).toBeCloseTo(0, 9);
    const loss = crossEntropy(SHELF_BASKETS, best, LAMBDA);
    for (const [d1, d2, db] of [[0.1, 0, 0], [0, -0.1, 0], [0, 0, 0.1], [-0.05, 0.05, -0.05]]) {
      expect(
        crossEntropy(SHELF_BASKETS, { w: [best.w[0] + d1, best.w[1] + d2], b: best.b + db }, LAMBDA),
      ).toBeGreaterThan(loss);
    }
    expect(crossEntropy(SHELF_BASKETS, best, 0)).toBeLessThan(crossEntropy(SHELF_BASKETS, COUNTING_FIT, 0));
    expect(accuracy(SHELF_BASKETS, best)).toBeGreaterThanOrEqual(0.8);
  });

  it("agrees with logistic gradient descent", () => {
    const best = logisticFit(SHELF_BASKETS, LAMBDA);
    const walked = descendLogistic(SHELF_BASKETS, { w: [0, 0], b: 0 }, 0.3, 4000, LAMBDA);
    expect(walked.w[0]).toBeCloseTo(best.w[0], 4);
    expect(walked.w[1]).toBeCloseTo(best.w[1], 4);
    expect(walked.b).toBeCloseTo(best.b, 4);
  });

  it("keeps weights finite on separable classes thanks to the λ = 0.01 penalty", () => {
    const separable: Vec2[] = [[-2, -1], [-1.5, -2], [-1, -1.2], [1, 1.2], [1.5, 2], [2, 1]];
    const best = logisticFit(separable, LAMBDA);
    expect(accuracy(separable, best)).toBe(1);
    expect(Math.hypot(...best.w)).toBeLessThan(50);
    expect(Number.isFinite(best.b)).toBe(true);
  });

  it("labels the first half 0 and the second half 1", () => {
    expect([0, 6, 7, 13].map((i) => labelOf(i, 14))).toEqual([0, 0, 1, 1]);
    expect(probability({ w: [1, 1], b: 0 }, [0, 0])).toBe(0.5);
  });
});
