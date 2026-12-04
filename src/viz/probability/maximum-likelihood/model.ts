import { createRng } from "@/viz/kit/math/rng";

export const TRUE_MU = 1;
export const TRUE_SIGMA = 0.8;

/** n points from N(1, 0.8²), seeded, plus an optional outlier. */
export function makeData(n: number, seed: number, outlier = false): number[] {
  const rng = createRng(seed);
  const xs = Array.from({ length: n }, () => Math.round(rng.normal(TRUE_MU, TRUE_SIGMA) * 100) / 100);
  if (outlier) xs.push(4.6);
  return xs;
}

const LOG_ROOT_2PI = 0.5 * Math.log(2 * Math.PI);

/** ln N(x | μ, σ²). */
export const logDensity = (x: number, mu: number, sigma: number) => -LOG_ROOT_2PI - Math.log(sigma) - ((x - mu) ** 2) / (2 * sigma * sigma);

/** Σ ln N(xᵢ | μ, σ²). */
export function logLikelihood(xs: readonly number[], mu: number, sigma: number): number {
  return xs.reduce((acc, x) => acc + logDensity(x, mu, sigma), 0);
}

/** Average negative log-likelihood, in nats per point: the loss we minimise. */
export const averageNll = (xs: readonly number[], mu: number, sigma: number) => -logLikelihood(xs, mu, sigma) / xs.length;

/** The maximum-likelihood estimates: the sample mean and the (1/n) standard deviation. */
export function mle(xs: readonly number[]): { mu: number; sigma: number } {
  const n = xs.length;
  const mu = xs.reduce((a, b) => a + b, 0) / n;
  const sigma = Math.sqrt(xs.reduce((a, x) => a + (x - mu) ** 2, 0) / n);
  return { mu, sigma };
}

/** Gradient of the average NLL with respect to (μ, σ). */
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

/** Average NLL on a grid of (μ, σ), row-major with σ along rows (top = largest σ). */
export function nllGrid(xs: readonly number[], mus: readonly [number, number], sigmas: readonly [number, number], nx: number, ny: number) {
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
