import { createRng, type Rng } from "@/viz/kit/math/rng";

/** A parent grain distribution on [0, 1] represented as a 32-bin piecewise-uniform histogram. */
export interface Shape {
  weights: Float64Array;
}

export const BINS = 32;
/** Sacks weighed per crank setting. */
export const SACK_COUNT = 1500;
/** Tally columns across the plaster wall. */
export const TALLY_COLS = 48;
/** The four detent settings on the crank: scoops per sack. */
export const SCOOP_COUNTS = [1, 2, 5, 30] as const;
export type ScoopCount = (typeof SCOOP_COUNTS)[number];

export const grainSpecs = {
  skewed: { label: "Exponential", f: (x: number) => Math.exp(-x * 5) },
  bimodal: {
    label: "Two kinds",
    f: (x: number) =>
      Math.exp(-(((x - 0.22) / 0.08) ** 2)) + 0.7 * Math.exp(-(((x - 0.78) / 0.1) ** 2)),
  },
  uniform: { label: "Level", f: () => 1 },
  /** All mass in one bin: finite variance, very narrow bell. */
  spike: { label: "Spike", f: (x: number) => (Math.abs(x - 0.578125) < 0.016 ? 1 : 0) },
} as const;

export type GrainId = keyof typeof grainSpecs;
export const GRAIN_IDS: readonly GrainId[] = ["skewed", "bimodal", "uniform", "spike"];

export function shapeFrom(f: (x: number) => number, bins = BINS): Shape {
  return {
    weights: Float64Array.from({ length: bins }, (_, i) => Math.max(0, f((i + 0.5) / bins))),
  };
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
export function sampler(shape: Shape): (rng: Rng) => number {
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

export function sampleStats(values: ArrayLike<number>): { mean: number; sd: number; skewness: number } {
  const n = values.length;
  if (n === 0) return { mean: NaN, sd: NaN, skewness: 0 };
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

export function parentOf(id: GrainId): {
  id: GrainId;
  label: string;
  shape: Shape;
  mean: number;
  variance: number;
  sd: number;
} {
  const shape = shapeFrom(grainSpecs[id].f);
  return { id, label: grainSpecs[id].label, shape, ...moments(shape) };
}

/** SACK_COUNT seeded sack weights, each the mean of n independent scoops; empty when n <= 0. */
export function sackWeights(id: GrainId, n: number): Float64Array {
  if (n <= 0) return new Float64Array(0);
  return sampleMeans(
    shapeFrom(grainSpecs[id].f),
    n,
    SACK_COUNT,
    createRng(23 + n * 101 + GRAIN_IDS.indexOf(id) * 7919),
  );
}

/** Bin sack weights on [0, 1] into `cols` tally columns (default TALLY_COLS = 48). */
export function tallyBins(
  weights: ArrayLike<number>,
  cols = TALLY_COLS,
): { counts: number[]; maxCount: number; peakCol: number } {
  const counts = new Array<number>(cols).fill(0);
  for (let i = 0; i < weights.length; i++) {
    const idx = Math.max(0, Math.min(cols - 1, Math.floor(weights[i] * cols)));
    counts[idx]++;
  }
  let maxCount = 0;
  let peakCol = 0;
  for (let c = 0; c < cols; c++) {
    if (counts[c] > maxCount) {
      maxCount = counts[c];
      peakCol = c;
    }
  }
  return { counts, maxCount, peakCol };
}

/** One representative sack of n scoops and its mean weight, for the weighbridge beam. */
export function oneSack(id: GrainId, n: number): { scoops: Float64Array; weight: number } {
  const draw = sampler(shapeFrom(grainSpecs[id].f));
  const rng = createRng(23 * 3 + n + GRAIN_IDS.indexOf(id) * 131);
  const scoops = Float64Array.from({ length: Math.max(0, n) }, () => draw(rng));
  let total = 0;
  for (const x of scoops) total += x;
  return { scoops, weight: scoops.length ? total / scoops.length : NaN };
}
