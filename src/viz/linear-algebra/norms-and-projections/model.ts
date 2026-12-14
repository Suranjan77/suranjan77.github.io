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

// ---------- Plate XXI: the pull's six states ----------
export const STATIONS = 6;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const stationOf = (value: number) => Math.round(clamp01(value) * (STATIONS - 1));
/** Which figure the pull shows: the rings round b (I-III) or round the origin O (IV-VI). */
export type Mode = "near" | "weights";
export const modeOf = (value: number): Mode => (stationOf(value) <= 2 ? "near" : "weights");

/**
 * p along the pull. I-II: 2 → 1. II-III: 1 → ∞ through 2 (the slider's map).
 * Through III the near figure holds ∞; the weights figure holds 2 at IV and goes
 * 2 → 1 between IV and V, then holds 1.
 */
export function pAt(value: number): number {
  const s = clamp01(value) * (STATIONS - 1);
  const mode = modeOf(value);
  let slider: number;
  if (mode === "near") {
    if (s <= 1) slider = 0.5 * (1 - s);
    else slider = Math.min(1, s - 1);
  } else {
    slider = s <= 3 ? 0.5 : s >= 4 ? 0 : 0.5 * (1 - (s - 3));
  }
  const p = pFromSlider(slider);
  return p < 1.001 ? 1 : p;
}

/** The first figure's point b and the slanted line through the frame's origin (direction a). */
export const NEAR_B: Vec2 = [0.3, 1.6];
export const NEAR_A: Vec2 = [1, -0.45];

/** The constraint line n·w = c, n a unit vector at angle φ. */
export const LINE_C = 1.8;
export const TURN_DEG = 12;
export const START_DEG = 30;
export const normalAt = (deg: number): Vec2 => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

export interface Touch {
  /** Where the rings are centred: b (near) or the origin (weights). */
  centre: Vec2;
  /** The first point the rings reach on the line. */
  contact: Vec2;
  /** The norm of (contact − centre): the touching ring's radius. */
  radius: number;
}

/** I-III: the first point of the line reached by rings of the p-norm round b. */
export function touchNear(p: number): Touch {
  const { point } = nearestOnLine(NEAR_B, NEAR_A, p);
  return { centre: NEAR_B, contact: point, radius: lpNorm([NEAR_B[0] - point[0], NEAR_B[1] - point[1]], p) };
}

/** IV-VI: the smallest p-norm point w on n·w = c, with n at `deg` degrees. */
export function touchWeights(p: number, deg = START_DEG): Touch {
  const n = normalAt(deg);
  let w = minNormOnLine(n, LINE_C, p);
  if (!Number.isFinite(w[0]) || !Number.isFinite(w[1])) w = minNormOnLine(n, LINE_C, 1);
  return { centre: [0, 0], contact: w, radius: lpNorm(w, p) };
}

/** True when one coordinate of w is exactly zero (to rounding): a sparse answer. */
export const onAxis = (w: Vec2): 0 | 1 | null => (Math.abs(w[1]) < 1e-9 ? 0 : Math.abs(w[0]) < 1e-9 ? 1 : null);

/** Radii of the hairline rings cut before the touching ring (never within 0.12 of it). */
export function ringRadii(touch: number, step = 0.25): number[] {
  const out: number[] = [];
  for (let k = 1; step * k < touch - 0.12; k++) out.push(step * k);
  return out;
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

/** The line is y = slope*x + intercept. A contact set is a segment, possibly a point. */
export function lineContacts(target: Vec2, slope: number, intercept: number, p: 1 | 2 | typeof Infinity) {
  const n: Vec2 = [-slope, 1];
  const c = intercept - dot(n, target);
  const shift = (v: Vec2): Vec2 => [target[0] + v[0], target[1] + v[1]];
  const a = minNormOnLine(n, c, p);
  const radius = lpNorm(a, p);
  let points: [Vec2, Vec2] = [shift(a), shift(a)];
  if (radius > 0 && p === Infinity && slope === 0) {
    points = [shift([-radius, c]), shift([radius, c])];
  }
  if (radius > 0 && p === 1 && Math.abs(slope) === 1) {
    points = [shift([c / n[0], 0]), shift([0, c])];
    if (points[0][0] > points[1][0]) points.reverse();
  }
  return { points, radius };
}
