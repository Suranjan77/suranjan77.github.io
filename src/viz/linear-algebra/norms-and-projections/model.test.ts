import { describe, expect, it } from "vitest";
import { dot, type Vec2 } from "@/viz/kit/math/vec";
import { LINE_C, NEAR_A, NEAR_B, ballOutline, lpNorm, minNormOnLine, nearestOnLine, normalAt, onAxis, pAt, pFromSlider, projectOntoLine, ringRadii, stationOf, touchNear, touchWeights } from "./model";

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
  const n = normalAt(30);
  const c = LINE_C;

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

describe("Plate XXI: the pull", () => {
  it("runs p from 2 at I through 1 at II and ∞ at III, via 2", () => {
    expect(pAt(0)).toBe(2);
    expect(pAt(0.2)).toBe(1);
    expect(pAt(0.25)).toBeGreaterThan(1);
    expect(pAt(0.25)).toBeLessThan(2);
    expect(pAt(0.3)).toBeCloseTo(2, 9);
    expect(pAt(0.35)).toBeGreaterThan(2);
    expect(pAt(0.4)).toBe(Infinity);
  });

  it("holds p at the weights stations: 2 at IV, 1 at V and VI", () => {
    expect(pAt(0.6)).toBe(2);
    expect(pAt(0.8)).toBe(1);
    expect(pAt(1)).toBe(1);
    expect(stationOf(0.6)).toBe(3);
  });

  it("touches at the foot of the perpendicular for L2, and no point of the line is nearer for any p", () => {
    for (const p of [1, 1.5, 2, 4, Infinity]) {
      const t = touchNear(p);
      for (let k = -300; k <= 300; k++) {
        const w: [number, number] = [k * 0.01 * NEAR_A[0], k * 0.01 * NEAR_A[1]];
        expect(lpNorm([w[0] - NEAR_B[0], w[1] - NEAR_B[1]], p)).toBeGreaterThanOrEqual(t.radius - 1e-7);
      }
    }
    const t2 = touchNear(2);
    const res: [number, number] = [NEAR_B[0] - t2.contact[0], NEAR_B[1] - t2.contact[1]];
    expect(res[0] * NEAR_A[0] + res[1] * NEAR_A[1]).toBeCloseTo(0, 6);
  });

  it("puts the L1 touch on an axis and the L2 touch off both", () => {
    expect(onAxis(touchWeights(1).contact)).not.toBeNull();
    expect(onAxis(touchWeights(2).contact)).toBeNull();
    expect(onAxis(touchWeights(Infinity).contact)).toBeNull();
  });

  it("lands on an axis for every 12° turn of the line at p = 1", () => {
    for (let k = -30; k <= 30; k++) expect(onAxis(touchWeights(1, 30 + 12 * k).contact)).not.toBeNull();
  });

  it("cuts rings every 0.25 and stops short of the touching ring", () => {
    expect(ringRadii(1)).toEqual([0.25, 0.5, 0.75]);
    expect(ringRadii(1.2).every((r) => r < 1.08)).toBe(true);
  });
});
