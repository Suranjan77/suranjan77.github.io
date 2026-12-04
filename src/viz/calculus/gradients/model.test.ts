import { describe, expect, it } from "vitest";
import { numericGradient } from "@/viz/kit/math/landscapes";
import { bowl, contourDirection, directionalDerivative, slice, steepestPath, surfaceIds, surfaces, unit } from "./model";

describe("gradients", () => {
  it("has an exact gradient for the tilted bowl", () => {
    const g = bowl.grad(0.7, -1.3);
    const n = numericGradient(bowl, 0.7, -1.3);
    expect(g[0]).toBeCloseTo(n[0], 6);
    expect(g[1]).toBeCloseTo(n[1], 6);
  });

  it("makes the directional derivative largest along the gradient, equal to its length", () => {
    for (const id of surfaceIds) {
      const l = surfaces[id];
      const [x, y] = [0.6, -0.8];
      const g = l.grad(x, y);
      const len = Math.hypot(...g);
      let best = -Infinity;
      for (let k = 0; k < 720; k++) best = Math.max(best, directionalDerivative(l, x, y, unit((k / 720) * 2 * Math.PI)));
      expect(best).toBeCloseTo(len, 3);
      expect(directionalDerivative(l, x, y, [g[0] / len, g[1] / len])).toBeCloseTo(len, 12);
    }
  });

  it("matches a finite difference along any direction", () => {
    const l = surfaces.rolling;
    const u = unit(2.1);
    const h = 1e-5;
    const numeric = (l.f(0.3 + h * u[0], 0.4 + h * u[1]) - l.f(0.3 - h * u[0], 0.4 - h * u[1])) / (2 * h);
    expect(directionalDerivative(l, 0.3, 0.4, u)).toBeCloseTo(numeric, 6);
  });

  it("finds zero rate of change along the contour", () => {
    for (const id of surfaceIds) {
      const l = surfaces[id];
      const t = contourDirection(l, 1.1, 0.5);
      expect(directionalDerivative(l, 1.1, 0.5, t)).toBeCloseTo(0, 12);
      expect(Math.hypot(...t)).toBeCloseTo(1, 12);
    }
  });

  it("climbs and descends monotonically along the steepest path", () => {
    const up = steepestPath(bowl, [0.5, 0.3], 1);
    const down = steepestPath(bowl, [2, 2], -1);
    for (let i = 1; i < up.length; i++) expect(bowl.f(...up[i])).toBeGreaterThan(bowl.f(...up[i - 1]));
    for (let i = 1; i < down.length; i++) expect(bowl.f(...down[i])).toBeLessThan(bowl.f(...down[i - 1]) + 1e-12);
    const end = down[down.length - 1];
    expect(Math.hypot(...end)).toBeLessThan(0.1);
  });

  it("slices along an axis with the partial derivative as slope", () => {
    const l = surfaces.rolling;
    const s = slice(l, 0.5, -0.2, "x", 601);
    const i = s.findIndex(([t]) => Math.abs(t - 0.5) < 1e-9);
    expect(i).toBeGreaterThan(0);
    const slope = (s[i + 1][1] - s[i - 1][1]) / (s[i + 1][0] - s[i - 1][0]);
    expect(slope).toBeCloseTo(l.grad(0.5, -0.2)[0], 3);
  });
});
