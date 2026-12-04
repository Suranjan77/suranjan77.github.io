import { invertMonotone, normalCdf, normalPdf } from "@/viz/kit/math/stats";
import type { Rng } from "@/viz/kit/math/rng";

/** Every distribution is drawn on this window. */
export const WINDOW: readonly [number, number] = [-4, 4];

export type DistributionId = "normal" | "bimodal" | "skewed" | "uniform";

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
