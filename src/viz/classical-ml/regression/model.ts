import { createRng } from "@/viz/kit/math/rng";
import type { Vec2 } from "@/viz/kit/math/vec";

/** A straightedge y = slope · x + intercept. */
export interface Line {
  slope: number;
  intercept: number;
}

/** A linear classifier: P(class 1 | x) = σ(w · x + b). */
export interface Classifier {
  w: Vec2;
  b: number;
}

/** Regularisation penalty used by `logisticFit` so weights stay finite on separable classes. */
export const LAMBDA = 0.01;
/** Fixed step size for linear chalk-walk gradient descent (converges cleanly on `BENCH_ROUNDS`). */
export const LINEAR_GD_RATE = 0.018;
/** Fixed step size for logistic gradient descent on `SHELF_BASKETS`. */
export const LOGISTIC_GD_RATE = 0.4;
/** Index of the highlighted rust-rimmed tree round on the bench. */
export const OUTLIER_INDEX = 8;
/** Capped visual thickness (world units) for surprise rings; engraved text carries true −ln p. */
export const MAX_RING_WIDTH = 14;

const round2 = (v: number) => Math.round(v * 100) / 100;
const clampTo = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/* ------------------------------------------------------------------ */
/* Bench rounds (linear regression, equal-unit axes: x ∈ [0,12], y ∈ [0,5]) */
/* ------------------------------------------------------------------ */

/**
 * Nine tree rounds laid along the inspection bench: (girth, age in tens of rings).
 * Both axes share one unit so residual squares are drawn to scale.
 * Index 8 (`OUTLIER_INDEX`) is the rust-rimmed far round.
 */
export const BENCH_ROUNDS: readonly Vec2[] = [
  [1.2, 1.05],
  [2.3, 1.55],
  [3.5, 1.35],
  [4.6, 2.25],
  [5.7, 2.15],
  [6.9, 2.95],
  [8.0, 2.75],
  [9.1, 3.45],
  [10.2, 3.85],
];

/** Returns a copy of `rounds` with the highlighted round moved to `outlier`. */
export function withOutlier(rounds: readonly Vec2[], outlier: Vec2): Vec2[] {
  const next = rounds.map(([x, y]) => [x, y] as Vec2);
  next[OUTLIER_INDEX] = [outlier[0], outlier[1]];
  return next;
}

/* ------------------------------------------------------------------ */
/* Linear regression                                                   */
/* ------------------------------------------------------------------ */

export const TRUE_LINE: Line = { slope: 0.55, intercept: 0.2 };

/** n points near the true line, x spread across [-2.4, 2.4], seeded. */
export function makeLinearData(n: number, seed: number, limit = 2.7): Vec2[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = -2.4 + (4.8 * (i + 0.5)) / n + rng.uniform(-0.2, 0.2);
    const y = TRUE_LINE.slope * x + TRUE_LINE.intercept + rng.normal(0, 0.45);
    return [round2(clampTo(x, limit)), round2(clampTo(y, limit))] as Vec2;
  });
}

export const predict = (line: Line, x: number): number => line.slope * x + line.intercept;

/** Signed residuals yᵢ − ŷᵢ. */
export const residuals = (points: readonly Vec2[], line: Line): number[] =>
  points.map(([x, y]) => y - predict(line, x));

/** Mean point (x̄, ȳ) of a set of points. */
export function meanPoint(points: readonly Vec2[]): Vec2 {
  const n = points.length || 1;
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x;
    my += y;
  }
  return [mx / n, my / n];
}

/** Sum of squared residuals: the total area of the residual squares. */
export function squaredError(points: readonly Vec2[], line: Line): number {
  let total = 0;
  for (const [x, y] of points) total += (y - predict(line, x)) ** 2;
  return total;
}

/** Ordinary least-squares line (exact normal equations). Flat through the mean if every x is equal. */
export function fitLine(points: readonly Vec2[]): Line {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  const [mx, my] = meanPoint(points);
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of points) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
  }
  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  return { slope, intercept: my - slope * mx };
}

/** Gradient of the mean squared error (1/n) Σ rᵢ² with respect to (slope, intercept). */
export function mseGradient(points: readonly Vec2[], line: Line): [number, number] {
  const n = points.length || 1;
  let gs = 0;
  let gi = 0;
  for (const [x, y] of points) {
    const r = y - predict(line, x);
    gs += -2 * r * x;
    gi += -2 * r;
  }
  return [gs / n, gi / n];
}

/** One fixed-step gradient descent step on the mean squared error. */
export function gdStep(points: readonly Vec2[], line: Line, rate = LINEAR_GD_RATE): Line {
  const [gs, gi] = mseGradient(points, line);
  return {
    slope: line.slope - rate * gs,
    intercept: line.intercept - rate * gi,
  };
}

/** k steps of gradient descent on the mean squared error. */
export function descendLinear(points: readonly Vec2[], line: Line, rate: number, k: number): Line {
  let cur = line;
  for (let i = 0; i < k; i++) cur = gdStep(points, cur, rate);
  return cur;
}

/** Coefficient of determination: 1 − SSE / SST. NaN when every y is equal. */
export function rSquared(points: readonly Vec2[], line: Line): number {
  const [, my] = meanPoint(points);
  let sst = 0;
  for (const [, y] of points) sst += (y - my) ** 2;
  return sst > 1e-12 ? 1 - squaredError(points, line) / sst : NaN;
}

/** Line through two knob positions on the bench. */
export function lineFromKnobs(left: Vec2, right: Vec2): Line {
  const dx = right[0] - left[0];
  const slope = Math.abs(dx) > 1e-6 ? (right[1] - left[1]) / dx : 0;
  return { slope, intercept: left[1] - slope * left[0] };
}

/** Two knob positions along a line at fixed horizontal stations xLeft and xRight. */
export function knobsFromLine(line: Line, xLeft: number, xRight: number): [Vec2, Vec2] {
  return [
    [xLeft, predict(line, xLeft)],
    [xRight, predict(line, xRight)],
  ];
}

/* ------------------------------------------------------------------ */
/* Nest shelf (logistic regression, two readings)                      */
/* ------------------------------------------------------------------ */

/**
 * Fourteen egg baskets on the nest shelf: first 7 are class 0 (bare),
 * last 7 are class 1 (hatched). Includes an overlapping pair near the centre
 * so cross-entropy and surprise rings clearly distinguish confident from hesitant errors.
 */
export const SHELF_BASKETS: readonly Vec2[] = [
  // Class 0 — bare nests (mostly left / lower)
  [-3.8, -0.55],
  [-3.1, 0.35],
  [-2.5, -0.75],
  [-1.9, 0.15],
  [-1.3, -0.65],
  [-0.7, 0.45],
  [0.55, -0.25], // overlapping bare nest on the right side
  // Class 1 — hatched nests (mostly right / upper)
  [-0.45, 0.25], // overlapping hatched nest on the left side
  [0.85, -0.45],
  [1.45, 0.6],
  [2.1, -0.15],
  [2.7, 0.75],
  [3.3, -0.35],
  [3.9, 0.55],
];

/**
 * A steep counting-oriented classifier for Step 5's starting state:
 * high accuracy (12/14), yet a confident mistake on the overlapping baskets
 * produces large surprise rings that `logisticFit` calms.
 */
export const COUNTING_FIT: Classifier = { w: [2.2, 0.85], b: 0.1 };

/** σ(z) = 1 / (1 + e^−z), without overflow for large |z|. */
export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

/** ln(1 + e^z), without overflow. */
export function softplus(z: number): number {
  return z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z));
}

export const logit = (p: number): number => Math.log(p / (1 - p));

export const score = (c: Classifier, [x, y]: Vec2): number => c.w[0] * x + c.w[1] * y + c.b;

export const probability = (c: Classifier, point: Vec2): number => sigmoid(score(c, point));

export const labelOf = (index: number, n: number): 0 | 1 => (index < Math.floor(n / 2) ? 0 : 1);

/** Exact surprise −ln p(true class) in nats for a single basket, computed stably via softplus. */
export function surprise(c: Classifier, point: Vec2, label: 0 | 1): number {
  const z = score(c, point);
  return label === 1 ? softplus(-z) : softplus(z);
}

/** Two overlapping clouds, seeded. */
export function makeClassData(n: number, seed: number, limit = 2.7): Vec2[] {
  const rng = createRng(seed);
  const half = Math.floor(n / 2);
  return Array.from({ length: n }, (_, i) => {
    const centre: Vec2 = i < half ? [-0.8, -0.6] : [0.8, 0.6];
    return [
      round2(clampTo(rng.normal(centre[0], 0.85), limit)),
      round2(clampTo(rng.normal(centre[1], 0.85), limit)),
    ] as Vec2;
  });
}

/**
 * Mean cross-entropy in nats, −(1/n) Σ [yᵢ ln pᵢ + (1 − yᵢ) ln(1 − pᵢ)],
 * plus an optional L2 penalty (λ/2)‖w‖². Readouts use λ = 0.
 */
export function crossEntropy(points: readonly Vec2[], c: Classifier, lambda = 0): number {
  const n = points.length || 1;
  let total = 0;
  points.forEach((point, i) => {
    total += surprise(c, point, labelOf(i, points.length));
  });
  return total / n + 0.5 * lambda * (c.w[0] ** 2 + c.w[1] ** 2);
}

/** Gradient of `crossEntropy` with respect to (w₁, w₂, b): (1/n) Σ (pᵢ − yᵢ)(xᵢ, 1) + λw. */
export function crossEntropyGradient(points: readonly Vec2[], c: Classifier, lambda = 0): [number, number, number] {
  const n = points.length || 1;
  let g1 = 0;
  let g2 = 0;
  let gb = 0;
  points.forEach((point, i) => {
    const e = probability(c, point) - labelOf(i, points.length);
    g1 += e * point[0];
    g2 += e * point[1];
    gb += e;
  });
  return [g1 / n + lambda * c.w[0], g2 / n + lambda * c.w[1], gb / n];
}

/** One gradient descent step on the (regularised) cross-entropy. */
export function logisticGdStep(
  points: readonly Vec2[],
  c: Classifier,
  rate = LOGISTIC_GD_RATE,
  lambda = LAMBDA,
): Classifier {
  const [g1, g2, gb] = crossEntropyGradient(points, c, lambda);
  return {
    w: [c.w[0] - rate * g1, c.w[1] - rate * g2],
    b: c.b - rate * gb,
  };
}

/** k steps of gradient descent on the (regularised) cross-entropy. */
export function descendLogistic(
  points: readonly Vec2[],
  c: Classifier,
  rate: number,
  k: number,
  lambda = LAMBDA,
): Classifier {
  let cur = c;
  for (let i = 0; i < k; i++) cur = logisticGdStep(points, cur, rate, lambda);
  return cur;
}

/** The (regularised) cross-entropy minimum by Newton's method from zero (default λ = 0.01). */
export function logisticFit(points: readonly Vec2[], lambda = LAMBDA): Classifier {
  let w1 = 0;
  let w2 = 0;
  let b = 0;
  for (let iter = 0; iter < 50; iter++) {
    const [g1, g2, gb] = crossEntropyGradient(points, { w: [w1, w2], b }, lambda);
    const n = points.length || 1;
    let h11 = 0;
    let h12 = 0;
    let h1b = 0;
    let h22 = 0;
    let h2b = 0;
    let hbb = 0;
    for (const point of points) {
      const p = probability({ w: [w1, w2], b }, point);
      const s = (p * (1 - p)) / n;
      h11 += s * point[0] * point[0];
      h12 += s * point[0] * point[1];
      h1b += s * point[0];
      h22 += s * point[1] * point[1];
      h2b += s * point[1];
      hbb += s;
    }
    h11 += lambda;
    h22 += lambda;
    hbb += 1e-9;
    const step = solve3(
      [
        [h11, h12, h1b],
        [h12, h22, h2b],
        [h1b, h2b, hbb],
      ],
      [g1, g2, gb],
    );
    if (!step) break;
    w1 -= step[0];
    w2 -= step[1];
    b -= step[2];
    if (Math.hypot(...step) < 1e-12) break;
  }
  return { w: [w1, w2], b };
}

/** Solves a 3×3 system by Cramer's rule; null if singular. */
function solve3(m: number[][], v: number[]): [number, number, number] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-14) return null;
  const col = (k: number) => m.map((row, i) => row.map((value, j) => (j === k ? v[i] : value)));
  return [det(col(0)) / d, det(col(1)) / d, det(col(2)) / d];
}

/** Share of baskets on the right side of the p = 0.5 boundary. */
export function accuracy(points: readonly Vec2[], c: Classifier): number {
  let right = 0;
  points.forEach((point, i) => {
    if ((score(c, point) >= 0 ? 1 : 0) === labelOf(i, points.length)) right++;
  });
  return points.length ? right / points.length : NaN;
}

/** Polar reading of a classifier's weight vector: angle in degrees [−180, 180] and length ‖w‖. */
export function weightPolar(c: Classifier): { angleDeg: number; length: number } {
  return {
    angleDeg: (Math.atan2(c.w[1], c.w[0]) * 180) / Math.PI,
    length: Math.hypot(c.w[0], c.w[1]),
  };
}

export const binaryRows: readonly Vec2[] = [[-2, 0], [-1, 0], [0, 0], [0, 1], [1, 1], [2, 1]];
export const binaryCases = [binaryRows, [...binaryRows, [-2, 1] as Vec2], [[-2, 0], [-1, 0], [1, 1], [2, 1], [3, 0]], [[-2, 0], [-1, 0], [1, 1], [2, 1]]] as const satisfies readonly (readonly Vec2[])[];

export function binaryReadout(line: Line, [x, y]: Vec2, threshold: number) {
  const z = predict(line, x);
  const p = sigmoid(z);
  const assigned = sigmoid(y === 1 ? z : -z);
  return { z, p, assigned, decision: Number(p >= threshold), squared: (z - y) ** 2, log: softplus(y === 1 ? -z : z) };
}

/** Gradient descent on the mean logistic loss plus 0.05 ‖(w,b)‖². */
export function fitBinaryRows(rows: readonly Vec2[]) {
  let slope = 0;
  let intercept = 0;
  for (let i = 0; i < 300; i++) {
    let dw = slope * 0.1;
    let db = intercept * 0.1;
    for (const [x, y] of rows) {
      const residual = (sigmoid(slope * x + intercept) - y) / rows.length;
      dw += residual * x;
      db += residual;
    }
    if (Math.hypot(dw, db) < 1e-7) return { slope, intercept, iterations: i, converged: true };
    slope -= 0.5 * dw;
    intercept -= 0.5 * db;
  }
  return { slope, intercept, iterations: 300, converged: false };
}
