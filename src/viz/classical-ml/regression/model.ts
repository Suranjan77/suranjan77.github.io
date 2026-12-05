import { createRng } from "@/viz/kit/math/rng";
import type { Vec2 } from "@/viz/kit/math/vec";

/** A line y = slope · x + intercept. */
export interface Line {
  slope: number;
  intercept: number;
}

const round2 = (v: number) => Math.round(v * 100) / 100;
const clampTo = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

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

export const predict = (line: Line, x: number) => line.slope * x + line.intercept;

/** Signed residuals yᵢ − ŷᵢ. */
export const residuals = (points: readonly Vec2[], line: Line) => points.map(([x, y]) => y - predict(line, x));

/** Sum of squared residuals: the total area of the residual squares. */
export function sse(points: readonly Vec2[], line: Line): number {
  let total = 0;
  for (const [x, y] of points) total += (y - predict(line, x)) ** 2;
  return total;
}

/** The ordinary least-squares line (closed form). Flat through the mean if every x is equal. */
export function leastSquares(points: readonly Vec2[]): Line {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x;
    my += y;
  }
  mx /= n;
  my /= n;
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

/** k steps of gradient descent on the mean squared error. */
export function descendLinear(points: readonly Vec2[], line: Line, rate: number, k: number): Line {
  let { slope, intercept } = line;
  for (let i = 0; i < k; i++) {
    const [gs, gi] = mseGradient(points, { slope, intercept });
    slope -= rate * gs;
    intercept -= rate * gi;
  }
  return { slope, intercept };
}

/** Coefficient of determination: 1 − SSE / SST. NaN when every y is equal. */
export function rSquared(points: readonly Vec2[], line: Line): number {
  const n = points.length;
  const my = points.reduce((a, [, y]) => a + y, 0) / n;
  let sst = 0;
  for (const [, y] of points) sst += (y - my) ** 2;
  return sst > 1e-12 ? 1 - sse(points, line) / sst : NaN;
}

/* ------------------------------------------------------------------ */
/* Logistic regression                                                 */
/* ------------------------------------------------------------------ */

/** A linear classifier: P(class 1 | x) = σ(w · x + b). */
export interface Classifier {
  w: Vec2;
  b: number;
}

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

export const logit = (p: number) => Math.log(p / (1 - p));

export const score = (c: Classifier, [x, y]: Vec2) => c.w[0] * x + c.w[1] * y + c.b;

export const probability = (c: Classifier, point: Vec2) => sigmoid(score(c, point));

/**
 * Two overlapping clouds: the first half labelled 0 (lower left), the second
 * half labelled 1 (upper right). Labels are by index: see `labelOf`.
 */
export function makeClassData(n: number, seed: number, limit = 2.7): Vec2[] {
  const rng = createRng(seed);
  const half = Math.floor(n / 2);
  return Array.from({ length: n }, (_, i) => {
    const centre: Vec2 = i < half ? [-0.8, -0.6] : [0.8, 0.6];
    return [round2(clampTo(rng.normal(centre[0], 0.85), limit)), round2(clampTo(rng.normal(centre[1], 0.85), limit))] as Vec2;
  });
}

export const labelOf = (index: number, n: number): 0 | 1 => (index < Math.floor(n / 2) ? 0 : 1);

/**
 * Mean cross-entropy in nats, −(1/n) Σ [yᵢ ln pᵢ + (1 − yᵢ) ln(1 − pᵢ)],
 * plus an L2 penalty (λ/2)‖w‖². Computed from scores with softplus so a
 * confident mistake is large but finite.
 */
export function crossEntropy(points: readonly Vec2[], c: Classifier, lambda = 0): number {
  const n = points.length || 1;
  let total = 0;
  points.forEach((point, i) => {
    const z = score(c, point);
    total += labelOf(i, points.length) === 1 ? softplus(-z) : softplus(z);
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

/** k steps of gradient descent on the (regularised) cross-entropy. */
export function descendLogistic(points: readonly Vec2[], c: Classifier, rate: number, k: number, lambda = 0): Classifier {
  let w1 = c.w[0];
  let w2 = c.w[1];
  let b = c.b;
  for (let i = 0; i < k; i++) {
    const [g1, g2, gb] = crossEntropyGradient(points, { w: [w1, w2], b }, lambda);
    w1 -= rate * g1;
    w2 -= rate * g2;
    b -= rate * gb;
  }
  return { w: [w1, w2], b };
}

/** The (regularised) cross-entropy minimum, by Newton's method from zero. */
export function fitLogistic(points: readonly Vec2[], lambda: number): Classifier {
  let w1 = 0;
  let w2 = 0;
  let b = 0;
  for (let iter = 0; iter < 50; iter++) {
    const [g1, g2, gb] = crossEntropyGradient(points, { w: [w1, w2], b }, lambda);
    // Hessian: (1/n) Σ p(1 − p) [x xᵀ] + λ on the weight block.
    const n = points.length || 1;
    let h11 = 0, h12 = 0, h1b = 0, h22 = 0, h2b = 0, hbb = 0;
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
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-14) return null;
  const col = (k: number) => m.map((row, i) => row.map((value, j) => (j === k ? v[i] : value)));
  return [det(col(0)) / d, det(col(1)) / d, det(col(2)) / d];
}

/** Share of points on the right side of the 0.5 boundary. */
export function accuracy(points: readonly Vec2[], c: Classifier): number {
  let right = 0;
  points.forEach((point, i) => {
    if ((score(c, point) >= 0 ? 1 : 0) === labelOf(i, points.length)) right++;
  });
  return points.length ? right / points.length : NaN;
}
