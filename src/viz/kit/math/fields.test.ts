import { describe, expect, it } from "vitest";
import { contourSegments, levels, sampleGrid } from "./contour";
import { numericGradient, ravine, rolling, rosenbrock, saddle } from "./landscapes";

describe("landscapes", () => {
  const all = [ravine(), rosenbrock, saddle, rolling];

  it("have gradients that match finite differences", () => {
    for (const l of all) {
      for (const [x, y] of [[0.3, -0.7], [-1.1, 1.4], [1.9, 0.2]]) {
        const exact = l.grad(x, y);
        const numeric = numericGradient(l, x, y);
        expect(exact[0]).toBeCloseTo(numeric[0], 5);
        expect(exact[1]).toBeCloseTo(numeric[1], 5);
      }
    }
  });

  it("have Hessians that match differences of the gradient", () => {
    const h = 1e-5;
    for (const l of all) {
      const [x, y] = [0.4, -0.9];
      const [a, b, c, d] = l.hessian(x, y);
      const gx1 = l.grad(x + h, y);
      const gx0 = l.grad(x - h, y);
      const gy1 = l.grad(x, y + h);
      const gy0 = l.grad(x, y - h);
      expect(a).toBeCloseTo((gx1[0] - gx0[0]) / (2 * h), 4);
      expect(c).toBeCloseTo((gx1[1] - gx0[1]) / (2 * h), 4);
      expect(b).toBeCloseTo((gy1[0] - gy0[0]) / (2 * h), 4);
      expect(d).toBeCloseTo((gy1[1] - gy0[1]) / (2 * h), 4);
    }
  });

  it("have zero gradient at their stated minima", () => {
    for (const l of all) {
      if (!l.minimum) continue;
      const g = l.grad(...l.minimum);
      expect(Math.hypot(...g)).toBeLessThan(1e-9);
    }
  });
});

describe("contours", () => {
  it("traces a circle for x² + y²", () => {
    const grid = sampleGrid((x, y) => x * x + y * y, { x: [-2, 2], y: [-2, 2] }, 81, 81);
    const segments = contourSegments(grid, 1);
    expect(segments.length).toBeGreaterThan(40);
    for (const [i0, j0] of segments) {
      const x = -2 + (4 * i0) / 80;
      const y = 2 - (4 * j0) / 80;
      expect(Math.hypot(x, y)).toBeCloseTo(1, 1);
    }
  });

  it("returns nothing for a level outside the range", () => {
    const grid = sampleGrid((x) => x, { x: [0, 1], y: [0, 1] }, 10, 10);
    expect(contourSegments(grid, 5)).toEqual([]);
  });

  it("spaces levels evenly inside the range", () => {
    expect(levels(0, 10, 4)).toEqual([2, 4, 6, 8]);
  });
});
