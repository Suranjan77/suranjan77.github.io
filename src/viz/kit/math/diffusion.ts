/**
 * Variance-preserving diffusion on a 2D Gaussian mixture, done exactly.
 *
 * Forward: x_t = √ᾱ(t)·x₀ + √(1 − ᾱ(t))·ε, with t ∈ [0, 1].
 * Because the data are a Gaussian mixture, p_t is again a mixture and its
 * score is known in closed form, so the ideal noise predictor
 * ε̂ = −√(1 − ᾱ)·∇log p_t needs no training. The samplers below are DDPM
 * (ancestral) and DDIM (deterministic) driven by that ideal predictor.
 */
import { createMixture, scaledLogDensity, scaledScore, type Mixture } from "./mixture";
import type { Rng } from "./rng";

export type Schedule = "linear" | "cosine";

const BETA_MIN = 0.1;
const BETA_MAX = 20;
const COSINE_S = 0.008;
const ALPHA_FLOOR = 1e-5;

/** ᾱ(t): the fraction of signal variance left at time t. ᾱ(0) = 1. */
export function alphaBar(schedule: Schedule, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  if (schedule === "linear") {
    // Continuous limit of DDPM's linear β schedule (Song et al., 2021).
    return Math.max(ALPHA_FLOOR, Math.exp(-(BETA_MIN * u + 0.5 * (BETA_MAX - BETA_MIN) * u * u)));
  }
  // Nichol & Dhariwal (2021).
  const f = (v: number) => Math.cos(((v + COSINE_S) / (1 + COSINE_S)) * (Math.PI / 2)) ** 2;
  return Math.max(ALPHA_FLOOR, f(u) / f(0));
}

/** Signal-to-noise ratio ᾱ / (1 − ᾱ). */
export function snr(schedule: Schedule, t: number): number {
  const a = alphaBar(schedule, t);
  return a / Math.max(1e-12, 1 - a);
}

export interface Dataset {
  mixture: Mixture;
  /** Class index of each mixture component. */
  classOf: readonly number[];
  classNames: readonly string[];
}

/**
 * Three labelled shapes: a ring, an arc and a tight cluster. Components are
 * small isotropic Gaussians placed along each shape.
 */
export function createDataset(): Dataset {
  const comps: { x: number; y: number; s: number; weight: number }[] = [];
  const classOf: number[] = [];
  // Ring, upper left.
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI;
    comps.push({ x: -0.95 + 0.62 * Math.cos(a), y: 0.55 + 0.62 * Math.sin(a), s: 0.07, weight: 1 });
    classOf.push(0);
  }
  // Arc, lower right.
  for (let k = 0; k < 10; k++) {
    const a = Math.PI * (1.05 + (0.9 * k) / 9);
    comps.push({ x: 0.75 + 0.95 * Math.cos(a) + 0.35, y: -0.2 + 0.95 * Math.sin(a) * 0.8, s: 0.07, weight: 1 });
    classOf.push(1);
  }
  // Cluster, upper right.
  for (const [x, y] of [[1.05, 1.05], [1.3, 0.85], [0.95, 0.78], [1.22, 1.22]]) {
    comps.push({ x, y, s: 0.09, weight: 2 });
    classOf.push(2);
  }
  return { mixture: createMixture(comps), classOf, classNames: ["ring", "arc", "cluster"] };
}

/** Component indices belonging to a class. */
export function classComponents(data: Dataset, c: number): number[] {
  const out: number[] = [];
  data.classOf.forEach((k, i) => {
    if (k === c) out.push(i);
  });
  return out;
}

/** Exact score ∇log p_t at (x, y), optionally conditioned on a set of components. */
export function scoreAt(mixture: Mixture, schedule: Schedule, t: number, x: number, y: number, out: [number, number] = [0, 0], only?: readonly number[]): [number, number] {
  const a = alphaBar(schedule, t);
  return scaledScore(mixture, x, y, Math.sqrt(a), 1 - a, out, only);
}

/** log p_t at (x, y). */
export function logDensityAt(mixture: Mixture, schedule: Schedule, t: number, x: number, y: number, only?: readonly number[]): number {
  const a = alphaBar(schedule, t);
  return scaledLogDensity(mixture, x, y, Math.sqrt(a), 1 - a, only);
}

/** The ideal noise prediction ε̂ = −√(1 − ᾱ)·score. */
export function epsHat(score: readonly [number, number], schedule: Schedule, t: number): [number, number] {
  const k = -Math.sqrt(1 - alphaBar(schedule, t));
  return [k * score[0], k * score[1]];
}

/** Tweedie's denoised estimate E[x₀ | x_t] = (x_t + (1 − ᾱ)·score) / √ᾱ. */
export function denoised(x: number, y: number, score: readonly [number, number], schedule: Schedule, t: number): [number, number] {
  const a = alphaBar(schedule, t);
  return [(x + (1 - a) * score[0]) / Math.sqrt(a), (y + (1 - a) * score[1]) / Math.sqrt(a)];
}

/** Times from 1 down to 0 for an n-step sampler. */
export function timeGrid(steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => 1 - i / steps);
}

export type Sampler = "ddpm" | "ddim";

/**
 * One reverse step from time t to s < t, in place on (pos[0], pos[1]), given
 * the noise prediction at (x_t, t). DDIM is deterministic; DDPM adds the
 * posterior's fresh noise (needs `rng`).
 */
export function reverseStep(
  pos: [number, number],
  eps: readonly [number, number],
  schedule: Schedule,
  t: number,
  s: number,
  sampler: Sampler,
  rng?: Rng,
): void {
  const at = alphaBar(schedule, t);
  const as = s <= 0 ? 1 : alphaBar(schedule, s);
  const sa = Math.sqrt(at);
  const sn = Math.sqrt(1 - at);
  const x0x = (pos[0] - sn * eps[0]) / sa;
  const x0y = (pos[1] - sn * eps[1]) / sa;
  let sigma2 = 0;
  if (sampler === "ddpm" && s > 0) sigma2 = ((1 - as) / (1 - at)) * (1 - at / as);
  const dir = Math.sqrt(Math.max(0, 1 - as - sigma2));
  pos[0] = Math.sqrt(as) * x0x + dir * eps[0];
  pos[1] = Math.sqrt(as) * x0y + dir * eps[1];
  if (sigma2 > 0 && rng) {
    const sd = Math.sqrt(sigma2);
    pos[0] += sd * rng.gaussian();
    pos[1] += sd * rng.gaussian();
  }
}

/**
 * Score used for classifier-free guidance at scale w:
 * (1 + w)·s(x | c) − w·s(x). w = 0 is plain conditional sampling.
 */
export function guidedScore(mixture: Mixture, schedule: Schedule, t: number, x: number, y: number, only: readonly number[], w: number, out: [number, number] = [0, 0]): [number, number] {
  const cond = scoreAt(mixture, schedule, t, x, y, [0, 0], only);
  const uncond = scoreAt(mixture, schedule, t, x, y);
  out[0] = (1 + w) * cond[0] - w * uncond[0];
  out[1] = (1 + w) * cond[1] - w * uncond[1];
  return out;
}

/** Runs a whole sampler from given starting noise; returns final positions. */
export function sample(
  mixture: Mixture,
  starts: readonly [number, number][],
  options: { schedule: Schedule; steps: number; sampler: Sampler; rng?: Rng; only?: readonly number[]; guidance?: number },
): [number, number][] {
  const grid = timeGrid(options.steps);
  const score: [number, number] = [0, 0];
  return starts.map(([x, y]) => {
    const pos: [number, number] = [x, y];
    for (let i = 0; i < options.steps; i++) {
      const t = grid[i];
      if (options.only && options.guidance !== undefined) guidedScore(mixture, options.schedule, t, pos[0], pos[1], options.only, options.guidance, score);
      else scoreAt(mixture, options.schedule, t, pos[0], pos[1], score, options.only);
      reverseStep(pos, epsHat(score, options.schedule, t), options.schedule, t, grid[i + 1], options.sampler, options.rng);
    }
    return pos;
  });
}

/** Nearest component of a point (for labelling samples by where they land). */
export function nearestComponent(mixture: Mixture, x: number, y: number): { index: number; distance: number } {
  let index = 0;
  let distance = Infinity;
  mixture.components.forEach((c, i) => {
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < distance) {
      distance = d;
      index = i;
    }
  });
  return { index, distance };
}
