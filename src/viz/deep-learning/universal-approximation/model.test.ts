import { describe, expect, it } from "vitest";
import {
  bestKink,
  bestNewKink,
  evaluate,
  evenKinks,
  fitOutputLayer,
  gapsAt,
  hingeSum,
  kinkGradient,
  maxError,
  mse,
  relu,
  sampleXs,
  solveLinear,
  targets,
  trainStep,
  trainSteps,
  worstPoint,
} from "./model";

describe("a line plus ReLU hinges", () => {
  it("solves a small linear system", () => {
    const v = solveLinear([[4, 1], [1, 3]], [1, 2]);
    expect(v[0]).toBeCloseTo(1 / 11, 12);
    expect(v[1]).toBeCloseTo(7 / 11, 12);
  });

  it("represents |x| exactly with one hinge", () => {
    const net = fitOutputLayer([0], Math.abs);
    expect(net.slope).toBeCloseTo(-1, 6);
    expect(net.weights[0]).toBeCloseTo(2, 6);
    expect(mse(net, Math.abs)).toBeCloseTo(0, 10);
  });

  it("fits any line with no hinges at all", () => {
    const net = fitOutputLayer([], (x) => 0.7 * x - 0.2);
    expect(net.slope).toBeCloseTo(0.7, 6);
    expect(net.bias).toBeCloseTo(-0.2, 6);
  });

  it("is piecewise linear: the slope changes by aₖ at each kink", () => {
    const net = { kinks: [-1, 0.5], weights: [1.5, -2], slope: 0.25, bias: 0.1 };
    const slopeAt = (x: number) => (evaluate(net, x + 1e-4) - evaluate(net, x - 1e-4)) / 2e-4;
    expect(slopeAt(-2)).toBeCloseTo(0.25, 6);
    expect(slopeAt(0)).toBeCloseTo(1.75, 6);
    expect(slopeAt(2)).toBeCloseTo(-0.25, 6);
    expect(relu(-3)).toBe(0);
  });

  it("hingeSum equals the fitted network at every one of the 121 sample points", () => {
    const xs = sampleXs();
    expect(xs).toHaveLength(121);
    const kinks = [-1.4, 0.1, 1.35];
    for (const { f } of Object.values(targets)) {
      const net = fitOutputLayer(kinks, f, xs);
      for (const x of xs) {
        expect(hingeSum(kinks, x, f, xs)).toBeCloseTo(evaluate(net, x), 12);
      }
    }
  });

  it("gets closer to any target as hinges are added", () => {
    for (const { f } of Object.values(targets)) {
      const errors = [1, 3, 7, 15, 31].map((n) => mse(fitOutputLayer(evenKinks(n), f), f));
      for (let i = 1; i < errors.length; i++) expect(errors[i]).toBeLessThan(errors[i - 1] + 1e-12);
      expect(errors.at(-1)!).toBeLessThan(2e-3);
    }
  });

  it("matches finite differences for the kink gradient, before and after refitting", () => {
    const f = targets.wave.f;
    const kinks = [-1.73, 0.41, 1.88];
    const net = fitOutputLayer(kinks, f);
    const g = kinkGradient(net, f);
    const h = 1e-6;
    for (let k = 0; k < kinks.length; k++) {
      const moved = (d: number) => kinks.map((c, j) => (j === k ? c + d : c));
      const fixed = (d: number) => mse({ ...net, kinks: moved(d) }, f);
      const refit = (d: number) => mse(fitOutputLayer(moved(d), f), f);
      expect(g[k]).toBeCloseTo((fixed(h) - fixed(-h)) / (2 * h), 5);
      expect(g[k]).toBeCloseTo((refit(h) - refit(-h)) / (2 * h), 4);
    }
  });

  it("a gradient step never raises the squared error", () => {
    for (const { f } of Object.values(targets)) {
      let kinks = [-2.4, -0.5, 0.4, 2.2];
      let prev = mse(fitOutputLayer(kinks, f), f);
      for (let i = 0; i < 60; i++) {
        kinks = trainStep(kinks, f);
        const now = mse(fitOutputLayer(kinks, f), f);
        expect(now).toBeLessThanOrEqual(prev + 1e-12);
        prev = now;
      }
    }
  });

  it("200-step descent lowers both squared error and max gap", () => {
    const f = targets.wave.f;
    const start = [-2.4, -0.4, 0.3, 1.9, 2.5];
    const beforeNet = fitOutputLayer(start, f);
    const trained = trainSteps(start, f, 200);
    const afterNet = fitOutputLayer(trained, f);
    expect(mse(afterNet, f)).toBeLessThan(mse(beforeNet, f) / 4);
    expect(maxError(afterNet, f)).toBeLessThan(maxError(beforeNet, f));
  });

  it("adding a kink at the largest gap via bestKink never raises the best-fit MSE", () => {
    for (const { f } of Object.values(targets)) {
      let kinks: number[] = [0.9];
      let prev = mse(fitOutputLayer(kinks, f), f);
      for (let k = 0; k < 5; k++) {
        const net = fitOutputLayer(kinks, f);
        const c = bestKink(gapsAt(net, f), kinks);
        expect(Math.abs(c)).toBeLessThan(3);
        kinks = [...kinks, c];
        const now = mse(fitOutputLayer(kinks, f), f);
        expect(now).toBeLessThanOrEqual(prev + 1e-12);
        prev = now;
      }
    }
  });

  it("adds each new hinge where it lowers the error most, and it always helps", () => {
    for (const { f } of Object.values(targets)) {
      let kinks: number[] = [];
      let previous = mse(fitOutputLayer(kinks, f), f);
      for (let k = 0; k < 6; k++) {
        const c = bestNewKink(kinks, f);
        expect(Math.abs(c)).toBeLessThan(3);
        kinks = [...kinks, c];
        const now = mse(fitOutputLayer(kinks, f), f);
        expect(now).toBeLessThan(previous);
        previous = now;
      }
    }
  });

  it("finds the sample with the largest error", () => {
    const f = targets.step.f;
    const net = fitOutputLayer([], f);
    const x = worstPoint(net, f);
    expect(maxError(net, f)).toBeCloseTo(Math.abs(evaluate(net, x) - f(x)), 12);
    expect(sampleXs()).toHaveLength(121);
  });
});
