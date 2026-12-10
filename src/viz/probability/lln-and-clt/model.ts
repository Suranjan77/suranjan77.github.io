import { createRng, type Rng } from "@/viz/kit/math/rng";

/** A distribution on [0, 1] drawn as a histogram: `bins` equal-width bins with these weights. */
export interface Shape {
  weights: Float64Array;
}

export const BINS = 32;

export const shapePresets = {
  uniform: { label: "Uniform", f: () => 1 },
  skewed: { label: "Skewed", f: (x: number) => Math.exp(-x * 5) },
  bimodal: { label: "Two bumps", f: (x: number) => Math.exp(-(((x - 0.22) / 0.08) ** 2)) + 0.7 * Math.exp(-(((x - 0.78) / 0.1) ** 2)) },
  edges: { label: "Edges", f: (x: number) => (x < 0.1 || x > 0.9 ? 1 : 0.02) },
  /** All the mass in one bin: a parent with very little spread. */
  spike: { label: "A spike", f: (x: number) => (Math.abs(x - 0.578125) < 0.016 ? 1 : 0) },
} as const;

export type PresetId = keyof typeof shapePresets;
export const presetIds = Object.keys(shapePresets) as PresetId[];

export function shapeFrom(f: (x: number) => number, bins = BINS): Shape {
  return { weights: Float64Array.from({ length: bins }, (_, i) => Math.max(0, f((i + 0.5) / bins))) };
}

function normalised(shape: Shape): Float64Array {
  const total = shape.weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return new Float64Array(shape.weights.length).fill(1 / shape.weights.length);
  return shape.weights.map((w) => w / total);
}

/**
 * Mean and variance of the piecewise-uniform density: each bin spreads its
 * mass evenly, so it contributes width²/12 of variance within itself.
 */
export function moments(shape: Shape): { mean: number; variance: number; sd: number } {
  const p = normalised(shape);
  const n = p.length;
  const w = 1 / n;
  let mean = 0;
  let second = 0;
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w;
    mean += p[i] * c;
    second += p[i] * (c * c + (w * w) / 12);
  }
  const variance = Math.max(0, second - mean * mean);
  return { mean, variance, sd: Math.sqrt(variance) };
}

/** A sampler for the shape: pick a bin by its weight, then a uniform point in it. */
export function sampler(shape: Shape) {
  const p = normalised(shape);
  const cdf = new Float64Array(p.length);
  let acc = 0;
  p.forEach((v, i) => {
    acc += v;
    cdf[i] = acc;
  });
  const n = p.length;
  return (rng: Rng) => {
    const u = rng.next() * acc;
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    return (lo + rng.next()) / n;
  };
}

/** `count` sample means, each of n independent draws. */
export function sampleMeans(shape: Shape, n: number, count: number, rng: Rng): Float64Array {
  const draw = sampler(shape);
  const out = new Float64Array(count);
  for (let k = 0; k < count; k++) {
    let total = 0;
    for (let i = 0; i < n; i++) total += draw(rng);
    out[k] = total / n;
  }
  return out;
}

export function sampleStats(values: ArrayLike<number>) {
  const n = values.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += values[i];
  mean /= n;
  let m2 = 0;
  let m3 = 0;
  for (let i = 0; i < n; i++) {
    const d = values[i] - mean;
    m2 += d * d;
    m3 += d * d * d;
  }
  m2 /= n;
  m3 /= n;
  return { mean, sd: Math.sqrt(m2), skewness: m2 > 0 ? m3 / Math.pow(m2, 1.5) : 0 };
}

/* ------------------------------------------------------------------ */
/* Plate III: a pile of means.                                         */
/* ------------------------------------------------------------------ */

export const STATIONS = 6;
/** The pile holds this many means. */
export const PILE_N = 1500;
/** How many draws each grain averages, per station (I has no pile). */
export const N_AT = [0, 1, 2, 5, 30, 30] as const;
/** VI's turn buttons step through these parents; I–V use the first. */
export const PARENTS: readonly PresetId[] = ["skewed", "bimodal", "uniform", "spike"];
export const PARENT_NAMES: Record<string, string> = { skewed: "exponential", bimodal: "two humps", uniform: "uniform", spike: "a spike" };
const SEED = 23;

export const nAt = (station: number) => N_AT[Math.max(0, Math.min(STATIONS - 1, station))];

/** The parent's shape and moments. */
export function parentOf(id: PresetId) {
  const shape = shapeFrom(shapePresets[id].f);
  return { id, shape, ...moments(shape) };
}

/** The pile: PILE_N seeded means of n draws each from the parent. */
export function meansPile(id: PresetId, n: number): Float64Array {
  if (n <= 0) return new Float64Array(0);
  return sampleMeans(shapeFrom(shapePresets[id].f), n, PILE_N, createRng(SEED + n * 101 + PARENTS.indexOf(id) * 7919));
}

/** Fig. 1: one draw of n, and its balance point. */
export function oneDraw(id: PresetId, n: number): { xs: Float64Array; mean: number } {
  const draw = sampler(shapeFrom(shapePresets[id].f));
  const rng = createRng(SEED * 3 + n);
  const xs = Float64Array.from({ length: Math.max(0, n) }, () => draw(rng));
  let total = 0;
  for (const x of xs) total += x;
  return { xs, mean: xs.length ? total / xs.length : NaN };
}
