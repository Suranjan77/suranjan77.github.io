/**
 * The maximum-likelihood model for "Likelihood".
 *
 * The data are drawn from one honest Gaussian — N(TRUE_MU, TRUE_SIGMA²) — and the
 * model *is* that Gaussian. So the maximum of the log-likelihood is the true
 * maximum, computable in closed form: the sample mean for μ̂ and the square root of
 * the variance for σ̂. Note plainly: σ̂ divides by n, not n−1 (the MLE is not an
 * unbiased estimate), and the plate says so at the furrow map's foot. All losses
 * and densities here are in nats — ln, never log₁₀ or log₂.
 *
 * The one behavioural change from the old file: `logDensity` guards `sigma <= 0`
 * to `-Infinity` (an impossible spread is priced as impossible, not as NaN).
 */
import { createRng } from "@/viz/kit/math/rng";

export const TRUE_MU = 1;
export const TRUE_SIGMA = 0.8;

/**
 * n honest heaps from N(TRUE_MU, TRUE_SIGMA²), rounded to two decimals, plus —
 * when `outlier` — one stray sack at 4.6 pushed unrounded. Seeded: the same seed
 * always gives the same heaps, in the same order. Never Math.random. No defaults
 * for n or seed; the plate's fixture is makeData(18, 3).
 */
export function makeData(n: number, seed: number, outlier = false): number[] {
  const rng = createRng(seed);
  const xs = Array.from({ length: n }, () =>
    Math.round((TRUE_MU + TRUE_SIGMA * rng.gaussian()) * 100) / 100,
  );
  if (outlier) xs.push(4.6);
  return xs;
}

const LOG_ROOT_2PI = 0.5 * Math.log(2 * Math.PI);

/**
 * The **log** of the normal pdf: ln N(x | μ, σ²), in nats —
 * −½·ln(2π) − ln σ − (x−μ)²/(2σ²). So `Math.exp(logDensity(...))` equals
 * `normalPdf(...)`. A non-positive spread is impossible: `-Infinity`, not NaN.
 */
export function logDensity(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return -Infinity;
  return -LOG_ROOT_2PI - Math.log(sigma) - ((x - mu) ** 2) / (2 * sigma * sigma);
}

/** Σ ln N(xᵢ | μ, σ²), in nats: the total evidence for (μ, σ). */
export function logLikelihood(xs: readonly number[], mu: number, sigma: number): number {
  return xs.reduce((acc, x) => acc + logDensity(x, mu, sigma), 0);
}

/** The loss we minimise: −(log-likelihood)/n, in nats per heap. */
export function averageNll(xs: readonly number[], mu: number, sigma: number): number {
  return -logLikelihood(xs, mu, sigma) / xs.length;
}

/**
 * The maximum-likelihood estimates: `{ mu: sample mean, sigma: square root of the
 * variance with the n denominator }` — the true maximum of the log-likelihood, not
 * an unbiased estimate. Same semantics as kit's `mean` and
 * `Math.sqrt(variance(...))`, computed inline here.
 */
export function mle(xs: readonly number[]): { mu: number; sigma: number } {
  const n = xs.length;
  const mu = xs.reduce((a, b) => a + b, 0) / n;
  const sigma = Math.sqrt(xs.reduce((a, x) => a + (x - mu) ** 2, 0) / n);
  return { mu, sigma };
}

/**
 * The partial derivatives of the **average NLL** (not the log-likelihood), with
 * respect to (μ, σ). With `s1 = Σ(x − μ)` and `s2 = Σ(x − μ)²`, this returns
 * `[-s1/(n·σ²), 1/σ − s2/(n·σ³)]`. Descent therefore **subtracts**:
 * `mu -= rate · g[0]`, `sigma -= rate · g[1]`.
 */
export function gradient(xs: readonly number[], mu: number, sigma: number): [number, number] {
  const n = xs.length;
  let s1 = 0;
  let s2 = 0;
  for (const x of xs) {
    s1 += x - mu;
    s2 += (x - mu) ** 2;
  }
  return [-s1 / (n * sigma * sigma), 1 / sigma - s2 / (n * sigma ** 3)];
}

/**
 * Mean NLL (`averageNll`, not the ×n sums) over a grid of (μ, σ). `mus` and
 * `sigmas` are range endpoints, not sample arrays; each cell is sampled at its
 * centre. Row-major `values[j * nx + i]`, with row 0 carrying the largest σ
 * (the `sigmas[1]` end). Also returns `min` and `max`.
 */
export function nllGrid(
  xs: readonly number[],
  mus: readonly [number, number],
  sigmas: readonly [number, number],
  nx: number,
  ny: number,
): { values: Float64Array; min: number; max: number } {
  const values = new Float64Array(nx * ny);
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j < ny; j++) {
    const sigma = sigmas[1] - ((sigmas[1] - sigmas[0]) * (j + 0.5)) / ny;
    for (let i = 0; i < nx; i++) {
      const mu = mus[0] + ((mus[1] - mus[0]) * (i + 0.5)) / nx;
      const v = averageNll(xs, mu, sigma);
      values[j * nx + i] = v;
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
  }
  return { values, min, max };
}