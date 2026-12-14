/**
 * Polynomial regression on a noisy sine, repeated over many training sets to
 * measure bias and variance. Polynomials use the Legendre basis on [−1, 1] so
 * the normal equations stay well conditioned up to degree 12.
 */
import { createRng } from "@/viz/kit/math/rng";

export const X_RANGE: [number, number] = [-1, 1];
export const NOISE = 0.35;
export const MAX_DEGREE = 12;
export const ENSEMBLE = 24;
const GRID = 241;

/** The curve the data come from. */
export const truth = (x: number) => Math.sin(2.8 * x + 0.5);

/** Evenly spaced points across the input range, used to average over x. */
export const grid: readonly number[] = Array.from({ length: GRID }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / (GRID - 1));

export interface Sample {
  x: number[];
  y: number[];
}

/**
 * n points with y = truth(x) + N(0, NOISE²). Each x is uniform within its own
 * slice of [−1, 1] (stratified), so no sample leaves a big gap at the edges.
 */
export function makeSample(seed: number, n: number): Sample {
  const rng = createRng(seed);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * (i + rng.next())) / n;
    x.push(v);
    y.push(truth(v) + NOISE * rng.gaussian());
  }
  return { x, y };
}

/** The seed of training set r in the family started by `seed`. */
export const sampleSeed = (seed: number, r: number) => 7919 * (seed + 1) + r;

/** P₀(x) … P_d(x) by Bonnet's recurrence. */
export function legendre(x: number, degree: number): number[] {
  const p = [1];
  if (degree >= 1) p.push(x);
  for (let k = 1; k < degree; k++) p.push(((2 * k + 1) * x * p[k] - k * p[k - 1]) / (k + 1));
  return p;
}

/** Solves A w = b in place by Gaussian elimination with partial pivoting. */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pivot][c])) pivot = r;
    [A[c], A[pivot]] = [A[pivot], A[c]];
    [b[c], b[pivot]] = [b[pivot], b[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const w = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * w[k];
    w[r] = s / A[r][r];
  }
  return w;
}

export interface Fit {
  degree: number;
  w: number[];
}

/**
 * Minimises (1/n) Σ (yᵢ − f(xᵢ))² + λ Σ_{k≥1} w_k² over polynomials of the
 * given degree. The constant term is not penalised. A tiny ridge keeps the
 * system solvable when there are fewer points than coefficients.
 */
export function fitPolynomial(sample: Sample, degree: number, lambda = 0): Fit {
  const m = degree + 1;
  const n = sample.x.length;
  const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const b = new Array<number>(m).fill(0);
  for (let i = 0; i < n; i++) {
    const p = legendre(sample.x[i], degree);
    for (let r = 0; r < m; r++) {
      b[r] += (p[r] * sample.y[i]) / n;
      for (let c = 0; c < m; c++) A[r][c] += (p[r] * p[c]) / n;
    }
  }
  for (let k = 1; k < m; k++) A[k][k] += lambda + 1e-10;
  return { degree, w: solve(A, b) };
}

export function predict(fit: Fit, x: number): number {
  const p = legendre(x, fit.degree);
  let s = 0;
  for (let k = 0; k < p.length; k++) s += fit.w[k] * p[k];
  return s;
}

/** Mean squared error on the training points. */
export function trainError(fit: Fit, sample: Sample): number {
  let s = 0;
  for (let i = 0; i < sample.x.length; i++) s += (sample.y[i] - predict(fit, sample.x[i])) ** 2;
  return s / sample.x.length;
}

/** Expected squared error on a fresh point: x uniform, y = truth(x) + noise. */
export function testError(fit: Fit): number {
  let s = 0;
  for (const x of grid) s += (predict(fit, x) - truth(x)) ** 2;
  return s / grid.length + NOISE * NOISE;
}

export interface Ensemble {
  fits: Fit[];
  samples: Sample[];
  /** The average fit, evaluated on `grid`. */
  mean: number[];
  /** Squared gap between the average fit and the truth, averaged over x. */
  bias2: number;
  /** Spread of the fits around their average, averaged over x. */
  variance: number;
  /** Training and test error, averaged over the training sets. */
  train: number;
  test: number;
}

/** Fits the same model to `count` independent training sets. */
export function ensemble(seed: number, n: number, degree: number, lambda: number, count = ENSEMBLE): Ensemble {
  const samples = Array.from({ length: count }, (_, r) => makeSample(sampleSeed(seed, r), n));
  const fits = samples.map((s) => fitPolynomial(s, degree, lambda));
  const values = fits.map((f) => grid.map((x) => predict(f, x)));
  const mean = grid.map((_, j) => values.reduce((s, v) => s + v[j], 0) / count);
  let bias2 = 0;
  let variance = 0;
  grid.forEach((x, j) => {
    bias2 += (mean[j] - truth(x)) ** 2 / grid.length;
    for (const v of values) variance += (v[j] - mean[j]) ** 2 / (grid.length * count);
  });
  const train = fits.reduce((s, f, r) => s + trainError(f, samples[r]), 0) / count;
  const test = fits.reduce((s, f) => s + testError(f), 0) / count;
  return { fits, samples, mean, bias2, variance, train, test };
}

export interface Curves {
  train: number[];
  test: number[];
  bias2: number[];
  variance: number[];
}

/** Ensemble errors for every degree from 0 to MAX_DEGREE. */
export function errorCurves(seed: number, n: number, lambda: number, count = ENSEMBLE): Curves {
  const out: Curves = { train: [], test: [], bias2: [], variance: [] };
  for (let d = 0; d <= MAX_DEGREE; d++) {
    const e = ensemble(seed, n, d, lambda, count);
    out.train.push(e.train);
    out.test.push(e.test);
    out.bias2.push(e.bias2);
    out.variance.push(e.variance);
  }
  return out;
}

/** The degree with the lowest value. */
export function argmin(values: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] < values[best]) best = i;
  return best;
}

/** Householder QR in a Legendre basis, with distinct x and degree < sample size. */
export function fitByQr(sample: Sample, degree: number): Fit {
  const a = sample.x.map(x => legendre(x, degree));
  const b = sample.y.slice();
  for (let k = 0; k <= degree; k++) {
    const v = a.slice(k).map(row => row[k]);
    v[0] += (v[0] < 0 ? -1 : 1) * Math.hypot(...v);
    const norm = Math.hypot(...v);
    if (norm < 1e-12) throw new Error("Polynomial design is numerically rank-deficient");
    const unit = v.map(value => value / norm);
    for (let j = k; j <= degree; j++) {
      const projection = unit.reduce((sum, value, i) => sum + value * a[k + i][j], 0);
      unit.forEach((value, i) => { a[k + i][j] -= 2 * value * projection; });
    }
    const projection = unit.reduce((sum, value, i) => sum + value * b[k + i], 0);
    unit.forEach((value, i) => { b[k + i] -= 2 * value * projection; });
  }
  const w = b.slice(0, degree + 1);
  for (let k = degree; k >= 0; k--) {
    for (let j = k + 1; j <= degree; j++) w[k] -= a[k][j] * w[j];
    w[k] /= a[k][k];
  }
  return { degree, w };
}

export function predictionError(values: readonly number[], target: number, noiseVariance = NOISE ** 2) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const biasSquared = (mean - target) ** 2;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return { mean, biasSquared, variance, noiseVariance, expectedError: biasSquared + variance + noiseVariance };
}
