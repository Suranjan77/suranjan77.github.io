import { describe, expect, it } from "vitest";
import { argmin, ensemble, errorCurves, fitPolynomial, legendre, makeSample, MAX_DEGREE, NOISE, predict, solve, testError, trainError, truth } from "./model";

describe("bias–variance model", () => {
  it("evaluates Legendre polynomials by their closed forms", () => {
    for (const x of [-0.9, -0.3, 0, 0.45, 1]) {
      const p = legendre(x, 4);
      expect(p[2]).toBeCloseTo((3 * x * x - 1) / 2, 12);
      expect(p[3]).toBeCloseTo((5 * x ** 3 - 3 * x) / 2, 12);
      expect(p[4]).toBeCloseTo((35 * x ** 4 - 30 * x * x + 3) / 8, 12);
    }
  });

  it("solves a linear system that needs pivoting", () => {
    const w = solve([[0, 2, 1], [1, 1, 0], [3, 0, 2]], [7, 3, 9]);
    [1, 2, 3].forEach((v, i) => expect(w[i]).toBeCloseTo(v, 12));
  });

  it("places one point in each slice of [−1, 1]", () => {
    const s = makeSample(3, 10);
    s.x.forEach((x, i) => {
      expect(x).toBeGreaterThanOrEqual(-1 + 0.2 * i);
      expect(x).toBeLessThan(-1 + 0.2 * (i + 1));
    });
    expect(makeSample(3, 10)).toEqual(s);
  });

  it("recovers a polynomial exactly from noise-free points", () => {
    const cubic = (x: number) => 0.5 - x + 2 * x ** 3;
    const x = Array.from({ length: 9 }, (_, i) => -1 + i / 4);
    const fit = fitPolynomial({ x, y: x.map(cubic) }, 3);
    for (const v of [-0.8, 0.1, 0.7]) expect(predict(fit, v)).toBeCloseTo(cubic(v), 6);
    expect(trainError(fit, { x, y: x.map(cubic) })).toBeLessThan(1e-12);
  });

  it("never raises the training error when the degree goes up", () => {
    const s = makeSample(8, 20);
    const errors = Array.from({ length: MAX_DEGREE + 1 }, (_, d) => trainError(fitPolynomial(s, d), s));
    for (let d = 1; d < errors.length; d++) expect(errors[d]).toBeLessThanOrEqual(errors[d - 1] + 1e-9);
  });

  it("scores the true curve at exactly the noise floor", () => {
    const x = Array.from({ length: 30 }, (_, i) => -1 + (2 * i) / 29);
    const fit = fitPolynomial({ x, y: x.map(truth) }, MAX_DEGREE);
    expect(testError(fit)).toBeCloseTo(NOISE * NOISE, 4);
  });

  it("splits the expected test error into bias², variance and noise exactly", () => {
    for (const degree of [1, 4, 10]) {
      const e = ensemble(2, 20, degree, 0);
      expect(e.test).toBeCloseTo(e.bias2 + e.variance + NOISE * NOISE, 9);
    }
  });

  const curves = errorCurves(0, 20, 0);

  it("traces a U-shaped test error while the training error keeps falling", () => {
    const best = argmin(curves.test);
    expect(best).toBeGreaterThanOrEqual(3);
    expect(best).toBeLessThanOrEqual(5);
    expect(curves.test[0]).toBeGreaterThan(2 * curves.test[best]);
    expect(curves.test[MAX_DEGREE]).toBeGreaterThan(2 * curves.test[best]);
    expect(curves.train[MAX_DEGREE]).toBeLessThan(curves.train[best]);
  });

  it("trades bias for variance as the degree grows", () => {
    expect(curves.bias2[0]).toBeGreaterThan(20 * curves.bias2[4]);
    expect(curves.variance[MAX_DEGREE]).toBeGreaterThan(20 * curves.variance[3]);
    expect(curves.variance[1]).toBeLessThan(curves.variance[8]);
  });

  it("tames a degree-12 fit with a penalty, until the penalty adds bias", () => {
    const lambdas = [0, 1e-3, 1e-2, 1e-1, 1];
    const runs = lambdas.map((l) => ensemble(0, 20, MAX_DEGREE, l));
    for (let i = 1; i < runs.length; i++) expect(runs[i].variance).toBeLessThan(runs[i - 1].variance);
    expect(runs[2].test).toBeLessThan(runs[0].test / 5);
    expect(runs[4].bias2).toBeGreaterThan(10 * runs[2].bias2);
    expect(runs[4].test).toBeGreaterThan(runs[2].test);
  });

  it("shrinks the variance with more data", () => {
    expect(ensemble(0, 40, 9, 0).variance).toBeLessThan(ensemble(0, 20, 9, 0).variance / 3);
  });
});
