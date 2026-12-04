import { describe, expect, it } from "vitest";
import { det } from "@/viz/kit/math/mat2";
import { epsFromSlider, images, layerWeights, mapIds, maps, numericJacobian, polygonArea, squareBoundary, warpedGrid, zoomed } from "./model";

describe("jacobians", () => {
  it("states exact Jacobians that match finite differences", () => {
    for (const id of mapIds) {
      for (const [x, y] of [[0.4, -0.9], [-1.2, 0.3], [0.05, 1.1]]) {
        const exact = maps[id].J(x, y);
        const numeric = numericJacobian(maps[id], x, y);
        for (let k = 0; k < 4; k++) expect(exact[k]).toBeCloseTo(numeric[k], 6);
      }
    }
  });

  it("scales small areas by |det J|", () => {
    for (const id of mapIds) {
      const p: [number, number] = [0.7, -0.4];
      const eps = 1e-3;
      const { exact } = images(maps[id], p, eps, 64);
      const ratio = Math.abs(polygonArea(exact)) / (eps * eps);
      expect(ratio).toBeCloseTo(Math.abs(det(maps[id].J(...p))), 3);
    }
  });

  it("makes the zoomed image converge to the linear one as the square shrinks", () => {
    const m = maps.square;
    const gap = (eps: number) => {
      const { exact, linear } = zoomed(m, [0.9, 0.6], eps);
      return Math.max(...exact.map(([x, y], i) => Math.hypot(x - linear[i][0], y - linear[i][1])));
    };
    expect(gap(0.4)).toBeGreaterThan(gap(0.04));
    expect(gap(0.04)).toBeGreaterThan(gap(0.004));
    // The error of a linear approximation is second order: ten times smaller ε, ten times smaller zoomed gap.
    expect(gap(0.04) / gap(0.004)).toBeCloseTo(10, 0);
  });

  it("preserves area everywhere under the swirl", () => {
    for (const [x, y] of [[0, 0], [1.3, -0.2], [-1.7, 1.1]]) expect(det(maps.swirl.J(x, y))).toBeCloseTo(1, 12);
  });

  it("gives a tanh layer the Jacobian diag(1 − a²)·W, which vanishes when saturated", () => {
    const { W } = layerWeights;
    const J0 = maps.layer.J(-0.1, 0.1);
    const [a, b] = maps.layer.F(-0.1, 0.1);
    expect(J0[0]).toBeCloseTo((1 - a * a) * W[0], 12);
    expect(J0[3]).toBeCloseTo((1 - b * b) * W[3], 12);
    const far = maps.layer.J(2.4, 2.4);
    expect(Math.abs(det(far))).toBeLessThan(0.01);
  });

  it("builds closed square boundaries, warped grids and a log-scale side", () => {
    const sq = squareBoundary([0, 0], 2, 4);
    expect(sq).toHaveLength(16);
    expect(polygonArea(sq)).toBeCloseTo(4, 12);
    const grid = warpedGrid(maps.square, 0.5, 10);
    expect(grid.length).toBe(2 * (Math.round((2 * 1.8) / 0.5) + 1));
    expect(epsFromSlider(0)).toBe(0.8);
    expect(epsFromSlider(1)).toBeCloseTo(0.01, 12);
  });
});
