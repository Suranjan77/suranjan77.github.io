import { invertMonotone, normalCdf, normalPdf } from "@/viz/kit/math/stats";
import { createRng, type Rng } from "@/viz/kit/math/rng";

/** Bounded drawing window; tails beyond it are clipped from the floor bins but included in the CDF. */
export const WINDOW: readonly [number, number] = [-4, 4];

/** Forty equal-width bins across WINDOW (bin width 0.2). */
export const BIN_COUNT = 40;

/** Full pour size. */
export const PILE_N = 2000;

/** Pinned seed for the scene's pours (same seed, same pile). */
export const DEFAULT_SEED = 17;

/** Exponential board rate; support starts at WINDOW[0] = -4. */
export const EXPONENTIAL_RATE = 2;

/** Five equally spaced chances for the Fig. 3 inset: equal drops, unequal landings. */
export const INSET_US: readonly number[] = [0.1, 0.3, 0.5, 0.7, 0.9];

export type DistributionId = "normal" | "exponential" | "bimodal";

export interface Distribution {
  id: DistributionId;
  label: string;
  pdf(x: number): number;
  cdf(x: number): number;
  /** F⁻¹(u). */
  quantile(u: number): number;
}

function fromCdf(
  id: DistributionId,
  label: string,
  pdf: (x: number) => number,
  cdf: (x: number) => number,
): Distribution {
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
};

export const distributionIds: DistributionId[] = Object.keys(distributions) as DistributionId[];

/** P(lo ≤ X ≤ hi), with the edges in either order. */
export function bandProbability(d: Distribution, a: number, b: number): number {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return d.cdf(hi) - d.cdf(lo);
}

/** Inverse-transform sampling: returns the uniform u and its inverse-CDF landing x = F⁻¹(u). */
export function drawSample(d: Distribution, rng: Rng): { u: number; x: number } {
  const u = rng.next();
  return { u, x: d.quantile(u) };
}

/** `n` seeded `{ u, x }` inverse-CDF draws from `d`. */
export function drawGrains(d: Distribution, n: number, seed: number): { u: number; x: number }[] {
  const rng = createRng(seed);
  const grains: { u: number; x: number }[] = [];
  for (let i = 0; i < n; i++) grains.push(drawSample(d, rng));
  return grains;
}

/** `n` seeded inverse-CDF landings from `d` (same sequence as `drawGrains(d, n, seed).map(g => g.x)`). */
export function drawSamples(d: Distribution, n: number, seed: number): number[] {
  const rng = createRng(seed);
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(drawSample(d, rng).x);
  return xs;
}

export function binIndex(x: number): number {
  const [lo, hi] = WINDOW;
  if (x < lo || x >= hi) return -1;
  return Math.floor(((x - lo) / (hi - lo)) * BIN_COUNT);
}

export function binWidth(): number {
  return (WINDOW[1] - WINDOW[0]) / BIN_COUNT;
}

/** Length-BIN_COUNT array counting landings per bin, clipping landings outside WINDOW. */
export function pileCounts(xs: readonly number[]): number[] {
  const counts = new Array<number>(BIN_COUNT).fill(0);
  for (const x of xs) {
    const b = binIndex(x);
    if (b >= 0) counts[b] += 1;
  }
  return counts;
}

/** Maximum of d.pdf(x) sampled over 401 points across WINDOW. */
export function peakDensity(d: Distribution): number {
  let max = 0;
  for (let i = 0; i <= 400; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 400;
    max = Math.max(max, d.pdf(x));
  }
  return max;
}
