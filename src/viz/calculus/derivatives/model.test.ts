import { describe, expect, it } from "vitest";
import { centralSlope, curveIds, curves, derivativeCurve, hFromSlider, oneSidedSlopes, secantError, secantSlope, tangentLine } from "./model";

describe("derivatives", () => {
  it("states exact derivatives that match central differences away from kinks", () => {
    for (const id of curveIds) {
      const c = curves[id];
      for (const x of [-1.7, -0.4, 0.9, 2.2]) {
        if (c.kink !== undefined && Math.abs(x - c.kink) < 0.01) continue;
        expect(c.df(x)).toBeCloseTo(centralSlope(c, x, 1e-5), 6);
      }
    }
  });

  it("has a secant error that shrinks roughly in proportion to h", () => {
    const c = curves.cubic;
    const e1 = secantError(c, 0.8, 0.1);
    const e2 = secantError(c, 0.8, 0.01);
    expect(e2).toBeLessThan(e1);
    expect(e1 / e2).toBeGreaterThan(8);
    expect(e1 / e2).toBeLessThan(12);
  });

  it("gives the exact chord slope for a cubic", () => {
    // ((x+h)³/4 − (x+h) − x³/4 + x)/h = 3x²/4 + 3xh/4 + h²/4 − 1
    const c = curves.cubic;
    const [x, h] = [1.2, 0.5];
    expect(secantSlope(c, x, h)).toBeCloseTo(0.75 * x * x + 0.75 * x * h + 0.25 * h * h - 1, 12);
  });

  it("finds different one-sided slopes at the ReLU kink", () => {
    const { left, right } = oneSidedSlopes(curves.relu, 0);
    expect(left).toBeCloseTo(0, 9);
    expect(right).toBeCloseTo(1, 9);
    const smooth = oneSidedSlopes(curves.sigmoid, 0);
    expect(smooth.left).toBeCloseTo(smooth.right, 5);
  });

  it("puts the tangent through the point with the derivative as slope", () => {
    const c = curves.wave;
    const [[x0, y0], [x1, y1]] = tangentLine(c, 0.7);
    expect((y1 - y0) / (x1 - x0)).toBeCloseTo(c.df(0.7), 12);
    const at = y0 + ((y1 - y0) * (0.7 - x0)) / (x1 - x0);
    expect(at).toBeCloseTo(c.f(0.7), 12);
  });

  it("traces f′ across the window and maps the slider on a log scale", () => {
    const points = derivativeCurve(curves.sigmoid, 11);
    expect(points[0][0]).toBe(-4);
    expect(points[10][0]).toBe(4);
    expect(points[5][1]).toBeCloseTo(0.375, 12);
    expect(hFromSlider(0)).toBe(2);
    expect(hFromSlider(1)).toBeCloseTo(0.001, 12);
    expect(hFromSlider(0.5)).toBeCloseTo(Math.sqrt(2 * 0.001), 12);
  });
});
