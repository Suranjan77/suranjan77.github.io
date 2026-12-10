import { invertMonotone, normalCdf, normalPdf } from "@/viz/kit/math/stats";
import { createRng, type Rng } from "@/viz/kit/math/rng";

/** Every distribution is drawn on this window. */
export const WINDOW: readonly [number, number] = [-4, 4];

/** The plate's six stations, I through VI; the pull's ruler carries one mark each. */
export const STATIONS = 6;

export type DistributionId = "normal" | "exponential" | "bimodal" | "skewed" | "uniform";

export interface Distribution {
  id: DistributionId;
  label: string;
  pdf(x: number): number;
  cdf(x: number): number;
  /** F⁻¹(u). */
  quantile(u: number): number;
}

const SKEW_SHAPE_SCALE = 0.85;
const SKEW_SHIFT = -3;
/** State IV's rate: the exponential's support starts at the window's left edge. */
export const EXPONENTIAL_RATE = 2;

function fromCdf(id: DistributionId, label: string, pdf: (x: number) => number, cdf: (x: number) => number): Distribution {
  return {
    id,
    label,
    pdf,
    cdf,
    quantile: (u) => invertMonotone(cdf, Math.min(1 - 1e-12, Math.max(1e-12, u)), -40, 40, 80),
  };
}

export const distributions: Record<DistributionId, Distribution> = {
  normal: fromCdf("normal", "Normal", (x) => normalPdf(x, 0, 1), (x) => normalCdf(x, 0, 1)),
  // Steepest at the left edge, flattening away to the right: the crowd follows the slope.
  exponential: fromCdf(
    "exponential",
    "Exponential",
    (x) => {
      const t = x - WINDOW[0];
      return t < 0 ? 0 : EXPONENTIAL_RATE * Math.exp(-EXPONENTIAL_RATE * t);
    },
    (x) => {
      const t = x - WINDOW[0];
      return t <= 0 ? 0 : 1 - Math.exp(-EXPONENTIAL_RATE * t);
    },
  ),
  bimodal: fromCdf(
    "bimodal",
    "Bimodal",
    (x) => 0.4 * normalPdf(x, -1.6, 0.55) + 0.6 * normalPdf(x, 1.2, 0.8),
    (x) => 0.4 * normalCdf(x, -1.6, 0.55) + 0.6 * normalCdf(x, 1.2, 0.8),
  ),
  // Gamma(k = 2, θ) shifted left: a skewed "waiting time" shape.
  skewed: fromCdf(
    "skewed",
    "Skewed",
    (x) => {
      const t = (x - SKEW_SHIFT) / SKEW_SHAPE_SCALE;
      return t <= 0 ? 0 : (t * Math.exp(-t)) / SKEW_SHAPE_SCALE;
    },
    (x) => {
      const t = (x - SKEW_SHIFT) / SKEW_SHAPE_SCALE;
      return t <= 0 ? 0 : 1 - Math.exp(-t) * (1 + t);
    },
  ),
  uniform: {
    id: "uniform",
    label: "Uniform",
    pdf: (x) => (x >= -2.5 && x <= 2.5 ? 1 / 5 : 0),
    cdf: (x) => Math.min(1, Math.max(0, (x + 2.5) / 5)),
    quantile: (u) => -2.5 + 5 * Math.min(1, Math.max(0, u)),
  },
};

export const distributionIds = Object.keys(distributions) as DistributionId[];

/** P(lo ≤ X ≤ hi), with the edges in either order. */
export function bandProbability(d: Distribution, a: number, b: number): number {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return d.cdf(hi) - d.cdf(lo);
}

/** Inverse-transform sampling: returns the uniform u and the sample F⁻¹(u). */
export function drawSample(d: Distribution, rng: Rng): { u: number; x: number } {
  const u = rng.next();
  return { u, x: d.quantile(u) };
}

/** State III: the pile is a sample of this many seeded draws. */
export const PILE_N = 2000;

/** Fig. 3: five equally spaced chances on the u rule — equal drops, unequal landings. */
export const ROUNDUL_US: readonly number[] = [0.1, 0.3, 0.5, 0.7, 0.9];

/** `n` seeded inverse-CDF draws from `d`: the chute's grain landings. */
export function drawSamples(d: Distribution, n: number, seed: number): number[] {
  const rng = createRng(seed);
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(drawSample(d, rng).x);
  return xs;
}

/** The stipple pile: one column per bin, counting where each landing falls. */
export function pileCounts(xs: readonly number[]): number[] {
  const counts = new Array<number>(BIN_COUNT).fill(0);
  for (const x of xs) {
    const b = binIndex(x);
    if (b >= 0) counts[b] += 1;
  }
  return counts;
}

export const BIN_COUNT = 40;

export function binIndex(x: number): number {
  const [lo, hi] = WINDOW;
  if (x < lo || x >= hi) return -1;
  return Math.floor(((x - lo) / (hi - lo)) * BIN_COUNT);
}

export function binWidth(): number {
  return (WINDOW[1] - WINDOW[0]) / BIN_COUNT;
}

/** Highest density value on the window (for scaling the plot). */
export function peakDensity(d: Distribution): number {
  let max = 0;
  for (let i = 0; i <= 400; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 400;
    max = Math.max(max, d.pdf(x));
  }
  return max;
}
