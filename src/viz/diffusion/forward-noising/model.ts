/**
 * The forward process, in closed form: a fixed cloud of data points and a
 * fixed noise draw for each, mixed at any time t, plus the rose-window pane
 * that weathers alongside the sample beds.
 */
import { alphaBar, createDataset, type Schedule } from "@/viz/kit/math/diffusion";
import { sampleMixture } from "@/viz/kit/math/mixture";
import { createRng } from "@/viz/kit/math/rng";

export const CLOUD_SEED = 42;
export const CLOUD_SIZE = 78; // 3 shapes × 26 pinned grains each
export const ROSE_SEED = 17;
export const ROSE_SIZE = 24;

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

/**
 * Deterministic [0, 1] greyscale pattern of a cathedral rose window:
 * central oculus, 8 lancet petals, and concentric lead rings.
 */
export function makeRoseWindow(size = ROSE_SIZE): Float32Array {
  const out = new Float32Array(size * size);
  const half = (size - 1) / 2;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const dx = (c - half) / half;
      const dy = (r - half) / half;
      const rad = Math.hypot(dx, dy);
      if (rad > 1.02) {
        out[r * size + c] = 0;
        continue;
      }
      const theta = Math.atan2(dy, dx);
      const oculus = Math.exp(-((rad / 0.22) ** 2) * 2.5);
      const ring1 = Math.exp(-(((rad - 0.34) / 0.08) ** 2));
      const ring2 = Math.exp(-(((rad - 0.88) / 0.09) ** 2));
      const petalAngle = 0.5 + 0.5 * Math.cos(8 * theta);
      const petalBand = rad > 0.24 && rad < 0.86 ? petalAngle * Math.sin(((rad - 0.24) / 0.62) * Math.PI) : 0;
      const value = Math.max(oculus * 0.95, ring1 * 0.85, ring2 * 0.9, petalBand * 0.88);
      out[r * size + c] = Math.max(0, Math.min(1, value));
    }
  }
  return out;
}

/**
 * Six deterministic grain indices spread across the three shapes
 * (two from the ring, two from the stripe/arc, two from the cluster).
 */
export function pickTrackedIndices(cloud: Cloud): readonly number[] {
  const ring: number[] = [];
  const stripe: number[] = [];
  const cluster: number[] = [];
  for (let i = 0; i < cloud.n; i++) {
    const x = cloud.x0[2 * i];
    const y = cloud.x0[2 * i + 1];
    if (x < 0) ring.push(i);
    else if (y < 0.25) stripe.push(i);
    else cluster.push(i);
  }
  const take = (arr: number[], a: number, b: number) =>
    arr.length >= 2 ? [arr[a % arr.length], arr[b % arr.length]] : arr.slice(0, 2);
  const picks = [...take(ring, 0, 5), ...take(stripe, 0, 5), ...take(cluster, 0, 5)];
  const unique = Array.from(new Set(picks));
  for (let i = 0; unique.length < 6 && i < cloud.n; i++) {
    if (!unique.includes(i)) unique.push(i);
  }
  return unique.slice(0, 6);
}
