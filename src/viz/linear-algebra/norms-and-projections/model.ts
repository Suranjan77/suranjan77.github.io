import { dot, project, type Vec2 } from "@/viz/kit/math/vec";

/** ‖v‖_p for p ≥ 1, with p = Infinity for the max norm. */
export function lpNorm(v: Vec2, p: number): number {
  const ax = Math.abs(v[0]);
  const ay = Math.abs(v[1]);
  if (p === Infinity) return Math.max(ax, ay);
  if (p === 1) return ax + ay;
  const m = Math.max(ax, ay);
  if (m === 0) return 0;
  return m * Math.pow(Math.pow(ax / m, p) + Math.pow(ay / m, p), 1 / p);
}

/** Slider position s ∈ [0, 1] → p: 0 → 1, ½ → 2, 1 → ∞. */
export function pFromSlider(s: number): number {
  if (s >= 0.999) return Infinity;
  return 1 / (1 - s);
}

export function formatP(p: number): string {
  if (p === Infinity) return "∞";
  return Number.isInteger(Math.round(p * 100) / 100) ? String(Math.round(p)) : p.toFixed(2);
}

/** Boundary of the ball ‖x‖_p = r, as a closed loop of points. */
export function ballOutline(p: number, r = 1, count = 240): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const dir: Vec2 = [Math.cos(t), Math.sin(t)];
    const k = r / lpNorm(dir, p);
    points.push([dir[0] * k, dir[1] * k]);
  }
  return points;
}

export interface Projection {
  /** The closest point to b on the line through the origin along a. */
  point: Vec2;
  residual: Vec2;
  distance: number;
  /** Coefficient t with point = t·a. */
  t: number;
}

/** Orthogonal projection of b onto span{a}: the least-squares fit. */
export function projectOntoLine(b: Vec2, a: Vec2): Projection {
  const aa = dot(a, a);
  const point = project(b, a);
  const residual: Vec2 = [b[0] - point[0], b[1] - point[1]];
  return { point, residual, distance: Math.hypot(...residual), t: aa === 0 ? 0 : dot(a, b) / aa };
}

/**
 * The point t·a nearest to b when distance is measured with the p-norm.
 * The distance is convex in t, so a golden-section search finds it.
 */
export function nearestOnLine(b: Vec2, a: Vec2, p: number): { point: Vec2; distance: number; t: number } {
  const aa = Math.hypot(...a);
  if (aa === 0) return { point: [0, 0], distance: lpNorm(b, p), t: 0 };
  const f = (t: number) => lpNorm([b[0] - t * a[0], b[1] - t * a[1]], p);
  const centre = dot(a, b) / (aa * aa);
  const span = (Math.hypot(...b) / aa) * 2 + 1;
  let lo = centre - span;
  let hi = centre + span;
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - g * (hi - lo);
  let x2 = lo + g * (hi - lo);
  let f1 = f(x1);
  let f2 = f(x2);
  for (let i = 0; i < 90; i++) {
    if (f1 <= f2) {
      hi = x2;
      x2 = x1;
      f2 = f1;
      x1 = hi - g * (hi - lo);
      f1 = f(x1);
    } else {
      lo = x1;
      x1 = x2;
      f1 = f2;
      x2 = lo + g * (hi - lo);
      f2 = f(x2);
    }
  }
  const t = (lo + hi) / 2;
  return { point: [t * a[0], t * a[1]], distance: f(t), t };
}

/** The line n·x = c through two points. */
export function lineThrough(p: Vec2, q: Vec2): { n: Vec2; c: number } {
  const n: Vec2 = [-(q[1] - p[1]), q[0] - p[0]];
  return { n, c: dot(n, p) };
}

/**
 * The smallest-p-norm point on the line n·x = c, exactly, via the dual norm
 * q = p/(p−1): the minimum is |c| / ‖n‖_q. For p = 1 the answer sits on an
 * axis (one coordinate is exactly zero): the reason L1 penalties give sparse
 * weights.
 */
export function minNormOnLine(n: Vec2, c: number, p: number): Vec2 {
  const an: Vec2 = [Math.abs(n[0]), Math.abs(n[1])];
  if (an[0] === 0 && an[1] === 0) return [0, 0];
  if (p === 1) {
    return an[0] >= an[1] ? [c / n[0], 0] : [0, c / n[1]];
  }
  if (p === Infinity) {
    const l1 = an[0] + an[1];
    return [(Math.sign(n[0]) * c) / l1, (Math.sign(n[1]) * c) / l1];
  }
  const q = p / (p - 1);
  const nq = Math.pow(an[0], q) + Math.pow(an[1], q);
  return [(Math.sign(n[0]) * Math.pow(an[0], q - 1) * c) / nq, (Math.sign(n[1]) * Math.pow(an[1], q - 1) * c) / nq];
}
