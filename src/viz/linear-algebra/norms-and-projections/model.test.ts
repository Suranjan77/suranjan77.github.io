import { describe, expect, it } from "vitest";
import { dot, type Vec2 } from "@/viz/kit/math/vec";
import { ballOutline, lineThrough, lpNorm, minNormOnLine, nearestOnLine, pFromSlider, projectOntoLine } from "./model";

describe("norms", () => {
  it("matches the familiar norms", () => {
    expect(lpNorm([3, -4], 1)).toBe(7);
    expect(lpNorm([3, -4], 2)).toBeCloseTo(5, 12);
    expect(lpNorm([3, -4], Infinity)).toBe(4);
    expect(lpNorm([0, 0], 3)).toBe(0);
  });

  it("orders the norms: ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁", () => {
    for (const v of [[1, 2], [-0.3, 0.9], [5, 0], [1, 1]] as Vec2[]) {
      expect(lpNorm(v, Infinity)).toBeLessThanOrEqual(lpNorm(v, 2) + 1e-12);
      expect(lpNorm(v, 2)).toBeLessThanOrEqual(lpNorm(v, 1) + 1e-12);
    }
  });

  it("maps the slider onto 1, 2 and ∞", () => {
    expect(pFromSlider(0)).toBe(1);
    expect(pFromSlider(0.5)).toBe(2);
    expect(pFromSlider(1)).toBe(Infinity);
  });

  it("draws unit balls whose points all have norm one", () => {
    for (const p of [1, 1.5, 2, 4, Infinity]) {
      for (const point of ballOutline(p, 1.7, 64)) expect(lpNorm(point, p)).toBeCloseTo(1.7, 9);
    }
  });
});

describe("projections", () => {
  it("leaves a residual perpendicular to the line", () => {
    const r = projectOntoLine([1.2, 2.1], [2, 0.5]);
    expect(dot(r.residual, [2, 0.5])).toBeCloseTo(0, 12);
  });

  it("is the closest point on the line", () => {
    const b: Vec2 = [-0.7, 1.9];
    const a: Vec2 = [1.5, 1];
    const best = projectOntoLine(b, a).distance;
    for (let t = -3; t <= 3; t += 0.01) expect(Math.hypot(b[0] - t * a[0], b[1] - t * a[1])).toBeGreaterThanOrEqual(best - 1e-9);
  });

  it("agrees with the orthogonal projection when p = 2", () => {
    const b: Vec2 = [1.4, -0.6];
    const a: Vec2 = [0.4, 1.3];
    const near = nearestOnLine(b, a, 2);
    const proj = projectOntoLine(b, a);
    expect(near.point[0]).toBeCloseTo(proj.point[0], 6);
    expect(near.point[1]).toBeCloseTo(proj.point[1], 6);
  });

  it("finds the nearest point under other norms too", () => {
    const b: Vec2 = [1.1, 2];
    const a: Vec2 = [2, 0.7];
    for (const p of [1, 3, Infinity]) {
      const near = nearestOnLine(b, a, p);
      for (let t = -3; t <= 3; t += 0.005) expect(lpNorm([b[0] - t * a[0], b[1] - t * a[1]], p)).toBeGreaterThanOrEqual(near.distance - 1e-7);
    }
  });
});

describe("smallest-norm point on a line", () => {
  const { n, c } = lineThrough([2, 0.4], [0.3, 1.6]);

  it("lies on the line", () => {
    for (const p of [1, 1.5, 2, 4, Infinity]) expect(dot(n, minNormOnLine(n, c, p))).toBeCloseTo(c, 9);
  });

  it("beats every other point on the line", () => {
    const direction: Vec2 = [n[1], -n[0]];
    for (const p of [1, 1.5, 2, 4, Infinity]) {
      const best = minNormOnLine(n, c, p);
      const bestNorm = lpNorm(best, p);
      for (let t = -3; t <= 3; t += 0.01) {
        expect(lpNorm([best[0] + t * direction[0], best[1] + t * direction[1]], p)).toBeGreaterThanOrEqual(bestNorm - 1e-9);
      }
    }
  });

  it("is sparse for p = 1 but not for p = 2", () => {
    const l1 = minNormOnLine(n, c, 1);
    const l2 = minNormOnLine(n, c, 2);
    expect(l1.filter((v) => v === 0)).toHaveLength(1);
    expect(l2.every((v) => Math.abs(v) > 1e-6)).toBe(true);
  });
});
