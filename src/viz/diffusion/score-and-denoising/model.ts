/**
 * The score field of the noisy data distribution, and the ideal denoiser
 * that follows from it (Tweedie's formula).
 */
import {
  alphaBar,
  createDataset,
  denoised,
  epsHat,
  logDensityAt,
  nearestComponent,
  scoreAt,
  type Schedule,
} from "@/viz/kit/math/diffusion";
import { sampleMixture, type Mixture } from "@/viz/kit/math/mixture";
import { createRng } from "@/viz/kit/math/rng";

/** Fixed schedule for the score-and-denoising lesson. */
export const SCHEDULE: Schedule = "cosine";

export const data = createDataset();

export interface Arrow {
  x: number;
  y: number;
  sx: number;
  sy: number;
}

/** Score vectors on an n × n grid over [−r, r]². */
export function arrowGrid(mixture: Mixture, schedule: Schedule, t: number, n = 21, r = 3): Arrow[] {
  const out: Arrow[] = [];
  const s: [number, number] = [0, 0];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -r + ((i + 0.5) / n) * 2 * r;
      const y = -r + ((j + 0.5) / n) * 2 * r;
      scoreAt(mixture, schedule, t, x, y, s);
      out.push({ x, y, sx: s[0], sy: s[1] });
    }
  }
  return out;
}

/**
 * Posterior probability that x_t came from each mixture component: the
 * weights the ideal denoiser averages over.
 */
export function responsibilities(mixture: Mixture, schedule: Schedule, t: number, x: number, y: number): number[] {
  const a = alphaBar(schedule, t);
  const sa = Math.sqrt(a);
  const logs = mixture.components.map((c) => {
    const v = a * c.s * c.s + (1 - a);
    const dx = x - sa * c.x;
    const dy = y - sa * c.y;
    return Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v);
  });
  const max = Math.max(...logs);
  const w = logs.map((l) => Math.exp(l - max));
  const total = w.reduce((p, q) => p + q, 0);
  return w.map((v) => v / total);
}

/** Probability of each class given x_t. */
export function classPosterior(schedule: Schedule, t: number, x: number, y: number): number[] {
  const r = responsibilities(data.mixture, schedule, t, x, y);
  const out = data.classNames.map(() => 0);
  r.forEach((v, k) => (out[data.classOf[k]] += v));
  return out;
}

export interface Probe {
  score: [number, number];
  eps: [number, number];
  x0: [number, number];
}

export function probe(schedule: Schedule, t: number, x: number, y: number): Probe {
  const score = scoreAt(data.mixture, schedule, t, x, y);
  return { score, eps: epsHat(score, schedule, t), x0: denoised(x, y, score, schedule, t) };
}

export interface NoisyExample {
  x0: [number, number];
  eps: [number, number];
  xt: [number, number];
}

/** Draws a data point, a noise vector, and their mix at time t. */
export function noisyExample(schedule: Schedule, t: number, seed: number): NoisyExample {
  const rng = createRng(seed);
  const x0 = sampleMixture(data.mixture, rng);
  const eps: [number, number] = [rng.gaussian(), rng.gaussian()];
  const a = alphaBar(schedule, t);
  return { x0, eps, xt: [Math.sqrt(a) * x0[0] + Math.sqrt(1 - a) * eps[0], Math.sqrt(a) * x0[1] + Math.sqrt(1 - a) * eps[1]] };
}

/** Mean squared error of the ideal ε prediction over many examples (the irreducible loss). */
export function idealLoss(schedule: Schedule, t: number, count: number, seed: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    const ex = noisyExample(schedule, t, seed * 100003 + i);
    const e = probe(schedule, t, ...ex.xt).eps;
    total += (e[0] - ex.eps[0]) ** 2 + (e[1] - ex.eps[1]) ** 2;
  }
  return total / count;
}

export interface DensityCell {
  x: number;
  y: number;
  /** Density normalized to [0, 1] relative to the grid maximum at the current t. */
  density: number;
}

/**
 * Evaluates the exact noisy density p_t(x) on a cols × rows grid over
 * [−rx, rx] × [−ry, ry], normalized by the grid peak so hachured sand tone
 * stays legible as the distribution spreads with t.
 */
export function densityGrid(
  mixture: Mixture,
  schedule: Schedule,
  t: number,
  cols = 30,
  rows = 18,
  rx = 2.9,
  ry = 1.75,
): DensityCell[] {
  const raw: { x: number; y: number; logp: number }[] = [];
  let maxLog = -Infinity;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = -rx + ((i + 0.5) / cols) * 2 * rx;
      const y = -ry + ((j + 0.5) / rows) * 2 * ry;
      const logp = logDensityAt(mixture, schedule, t, x, y);
      if (logp > maxLog) maxLog = logp;
      raw.push({ x, y, logp });
    }
  }
  return raw.map(({ x, y, logp }) => ({
    x,
    y,
    density: Math.exp(logp - maxLog),
  }));
}

export interface ShardComparison {
  x0: [number, number];
  xt: [number, number];
  trueEps: [number, number];
  predEps: [number, number];
  gap: number;
}

/**
 * Draws one noisy pane shard from the data distribution at time t and pairs
 * its true noise ε with the ideal denoiser's predicted noise ε̂ = epsHat(score).
 */
export function shardComparison(t: number, seed: number, schedule: Schedule = SCHEDULE): ShardComparison {
  const ex = noisyExample(schedule, t, seed);
  const score = scoreAt(data.mixture, schedule, t, ex.xt[0], ex.xt[1]);
  const predEps = epsHat(score, schedule, t);
  const gap = Math.hypot(ex.eps[0] - predEps[0], ex.eps[1] - predEps[1]);
  return { x0: ex.x0, xt: ex.xt, trueEps: ex.eps, predEps, gap };
}

/** Describes whether a denoised estimate lands on one of the three beds or on empty floor between them. */
export function bedLanding(x: number, y: number): "between the beds" | "on the ring" | "on the arc" | "on the cluster" {
  const nearest = nearestComponent(data.mixture, x, y);
  if (nearest.distance > 0.34) return "between the beds";
  const name = data.classNames[data.classOf[nearest.index]];
  if (name === "ring") return "on the ring";
  if (name === "arc") return "on the arc";
  return "on the cluster";
}
