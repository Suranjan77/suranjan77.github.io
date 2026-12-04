import { describe, expect, it } from "vitest";
import { contraction, descend, etaLimit, fnIds, makeFns, regime, taylor } from "./model";

const fns = makeFns(1.5);

describe("taylor and curvature", () => {
  it("states derivatives that match finite differences", () => {
    const h = 1e-4;
    for (const id of fnIds) {
      const fn = fns[id];
      for (const x of [-1.3, 0.2, 1.7]) {
        expect(fn.d1(x)).toBeCloseTo((fn.f(x + h) - fn.f(x - h)) / (2 * h), 6);
        expect(fn.d2(x)).toBeCloseTo((fn.d1(x + h) - fn.d1(x - h)) / (2 * h), 6);
      }
    }
  });

  it("has errors that shrink one order faster for each extra term", () => {
    const fn = fns.cosine;
    const a = 0.4;
    for (const order of [0, 1, 2] as const) {
      const T = taylor(fn, a, order);
      const e1 = Math.abs(fn.f(a + 0.1) - T(a + 0.1));
      const e2 = Math.abs(fn.f(a + 0.01) - T(a + 0.01));
      // error ∝ d^(order+1): ten times closer, 10^(order+1) times smaller (roughly).
      expect(Math.log10(e1 / e2)).toBeCloseTo(order + 1, 0);
    }
  });

  it("matches a quadratic exactly at second order", () => {
    const T = taylor(fns.quadratic, 1.2, 2);
    for (const x of [-3, 0, 2.5]) expect(T(x)).toBeCloseTo(fns.quadratic.f(x), 12);
  });

  it("multiplies the distance by 1 − ηλ on a quadratic", () => {
    const xs = descend(fns.quadratic, 2, 0.3, 5);
    for (let k = 1; k < xs.length; k++) expect(xs[k] / xs[k - 1]).toBeCloseTo(contraction(0.3, 1.5), 12);
  });

  it("diverges exactly when η passes 2/λ", () => {
    const limit = etaLimit(1.5);
    const below = descend(fns.quadratic, 1, limit * 0.98, 200);
    const above = descend(fns.quadratic, 1, limit * 1.02, 200);
    expect(Math.abs(below[below.length - 1])).toBeLessThan(0.2);
    expect(Math.abs(above[above.length - 1])).toBeGreaterThan(5);
    expect(regime(0.2, 1.5)).toBe("slow");
    expect(regime(0.5, 1.5)).toBe("fast");
    expect(regime(1, 1.5)).toBe("oscillating");
    expect(regime(1.4, 1.5)).toBe("diverging");
  });

  it("stops recording once the iterates blow up", () => {
    const xs = descend(fns.quadratic, 1, 10, 100);
    expect(xs.length).toBeLessThan(101);
    expect(Math.abs(xs[xs.length - 1])).toBeGreaterThan(1e6);
  });
});
