/**
 * The forward process, in closed form: a fixed cloud of data points and a
 * fixed noise draw for each, mixed at any time t.
 */
import { alphaBar, createDataset, type Schedule } from "@/viz/kit/math/diffusion";
import { sampleMixture } from "@/viz/kit/math/mixture";
import { createRng } from "@/viz/kit/math/rng";

export interface Cloud {
  n: number;
  /** x₀ interleaved (x, y). */
  x0: Float32Array;
  /** ε interleaved (x, y). */
  eps: Float32Array;
}

export function makeCloud(n: number, seed: number): Cloud {
  const data = createDataset();
  const rng = createRng(seed);
  const x0 = new Float32Array(2 * n);
  const eps = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const [x, y] = sampleMixture(data.mixture, rng);
    x0[2 * i] = x;
    x0[2 * i + 1] = y;
    eps[2 * i] = rng.gaussian();
    eps[2 * i + 1] = rng.gaussian();
  }
  return { n, x0, eps };
}

/** x_t = √ᾱ·x₀ + √(1 − ᾱ)·ε for every point, written into `out`. */
export function noise(cloud: Cloud, schedule: Schedule, t: number, out = new Float32Array(2 * cloud.n)): Float32Array {
  const a = alphaBar(schedule, t);
  const sa = Math.sqrt(a);
  const sn = Math.sqrt(1 - a);
  for (let k = 0; k < 2 * cloud.n; k++) out[k] = sa * cloud.x0[k] + sn * cloud.eps[k];
  return out;
}

/** The path of one point as t runs from 0 to 1. */
export function journey(x0: readonly [number, number], eps: readonly [number, number], schedule: Schedule, samples = 60): [number, number][] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const a = alphaBar(schedule, i / samples);
    return [Math.sqrt(a) * x0[0] + Math.sqrt(1 - a) * eps[0], Math.sqrt(a) * x0[1] + Math.sqrt(1 - a) * eps[1]];
  });
}

export interface Picture {
  rows: number;
  cols: number;
  /** Pixel values in [−1, 1]. */
  x0: Float32Array;
  eps: Float32Array;
}

/** Wraps a [0, 1] greyscale image with a fixed noise draw per pixel. */
export function makePicture(rows: number, cols: number, values: ArrayLike<number>, seed: number): Picture {
  const rng = createRng(seed);
  const x0 = new Float32Array(rows * cols);
  const eps = new Float32Array(rows * cols);
  for (let k = 0; k < rows * cols; k++) {
    x0[k] = 2 * values[k] - 1;
    eps[k] = rng.gaussian();
  }
  return { rows, cols, x0, eps };
}

export function noisePicture(p: Picture, schedule: Schedule, t: number, out = new Float32Array(p.rows * p.cols)): Float32Array {
  const a = alphaBar(schedule, t);
  const sa = Math.sqrt(a);
  const sn = Math.sqrt(1 - a);
  for (let k = 0; k < out.length; k++) out[k] = sa * p.x0[k] + sn * p.eps[k];
  return out;
}

/** The time at which signal and noise have equal variance (SNR = 1). */
export function halfwayTime(schedule: Schedule): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (alphaBar(schedule, mid) > 0.5) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Mean and variance of one coordinate across the cloud. */
export function coordinateStats(points: Float32Array, axis: 0 | 1): { mean: number; variance: number } {
  const n = points.length / 2;
  let m = 0;
  for (let i = 0; i < n; i++) m += points[2 * i + axis];
  m /= n;
  let v = 0;
  for (let i = 0; i < n; i++) v += (points[2 * i + axis] - m) ** 2;
  return { mean: m, variance: v / n };
}
