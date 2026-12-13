import { describe, expect, it } from "vitest";
import { climb, contourLevels, f, grad } from "./model";

const numericGrad = (x: number, y: number): [number, number] => {
  const h = 1e-5;
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
};

describe("the hill country", () => {
  it("grad matches central differences at five points", () => {
    const points: readonly (readonly [number, number])[] = [
      [0, 0], [1.2, -0.8], [1, -1], [-1, 1], [-2, 1.3],
    ];
    for (const [x, y] of points) {
      const g = grad(x, y);
      const n = numericGrad(x, y);
      expect(Math.abs(g[0] - n[0])).toBeLessThan(1e-4);
      expect(Math.abs(g[1] - n[1])).toBeLessThan(1e-4);
    }
  });

  it("puts the summit at (1, −1) and the pit at (−1, 1)", () => {
    expect(f(1, -1)).toBeCloseTo(4, 12);
    expect(f(-1, 1)).toBeCloseTo(-4, 12);
    expect(Math.hypot(...grad(1, -1))).toBeLessThan(1e-12);
    expect(Math.hypot(...grad(-1, 1))).toBeLessThan(1e-12);
  });

  it("all four critical points are flat — the saddles included", () => {
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      expect(Math.hypot(...grad(x, y))).toBeLessThan(1e-6);
    }
  });

  it("the climb along u = ∇f is |∇f|, and scaling u changes nothing", () => {
    const g = grad(0.5, 0.4);
    expect(Math.abs(climb(0.5, 0.4, g) - Math.hypot(g[0], g[1]))).toBeLessThan(1e-12);
    expect(climb(0.5, 0.4, [2 * g[0], 2 * g[1]])).toBeCloseTo(climb(0.5, 0.4, g), 12);
    // grad(−1.5, −0.6) = [−3.75, −1.92], so due west the climb is 3.75.
    expect(climb(-1.5, -0.6, [-1, 0])).toBeCloseTo(3.75, 12);
  });

  it("every contour vertex sits on its own height", () => {
    const levels = contourLevels(0.5);
    expect(levels.map((l) => l.height)).toEqual([
      -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5,
    ]);
    for (const level of levels) {
      for (const loop of level.loops) {
        for (const v of loop) {
          expect(Math.abs(f(v[0], v[1]) - level.height)).toBeLessThan(1e-3);
        }
      }
    }
  });
});
