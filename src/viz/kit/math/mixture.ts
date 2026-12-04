/**
 * Isotropic Gaussian mixtures in 2D, with the exact score at any noise level.
 *
 * If data come from a mixture of N(μ_k, s_k² I) and you add N(0, σ² I) noise,
 * the noisy data are again a mixture, of N(μ_k, (s_k² + σ²) I). Its score
 * ∇ log p_σ(x) has a closed form, so diffusion can be shown exactly, with no
 * trained network.
 */
import type { Rng } from "./rng";

export interface MixtureComponent {
  x: number;
  y: number;
  /** Standard deviation of the component (isotropic). */
  s: number;
  weight: number;
}

export interface Mixture {
  components: readonly MixtureComponent[];
}

export function createMixture(components: readonly MixtureComponent[]): Mixture {
  const total = components.reduce((acc, c) => acc + c.weight, 0);
  return { components: components.map((c) => ({ ...c, weight: c.weight / total })) };
}

/** Log density of the mixture convolved with N(0, σ² I). */
export function logDensity(mixture: Mixture, x: number, y: number, sigma = 0): number {
  let max = -Infinity;
  const terms: number[] = [];
  for (const c of mixture.components) {
    const v = c.s * c.s + sigma * sigma;
    const dx = x - c.x;
    const dy = y - c.y;
    const term = Math.log(c.weight) - Math.log(2 * Math.PI * v) - (dx * dx + dy * dy) / (2 * v);
    terms.push(term);
    if (term > max) max = term;
  }
  let total = 0;
  for (const term of terms) total += Math.exp(term - max);
  return max + Math.log(total);
}

/**
 * Exact score ∇ log p_σ(x, y), written into `out` to avoid allocation in
 * animation loops. Returns `out`.
 */
export function score(mixture: Mixture, x: number, y: number, sigma: number, out: [number, number] = [0, 0]): [number, number] {
  const n = mixture.components.length;
  let max = -Infinity;
  // First pass: log responsibilities (unnormalised).
  for (let k = 0; k < n; k++) {
    const c = mixture.components[k];
    const v = c.s * c.s + sigma * sigma;
    const dx = x - c.x;
    const dy = y - c.y;
    const term = Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v);
    if (term > max) max = term;
  }
  let total = 0;
  let gx = 0;
  let gy = 0;
  for (let k = 0; k < n; k++) {
    const c = mixture.components[k];
    const v = c.s * c.s + sigma * sigma;
    const dx = x - c.x;
    const dy = y - c.y;
    const r = Math.exp(Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v) - max);
    total += r;
    gx += (r * (c.x - x)) / v;
    gy += (r * (c.y - y)) / v;
  }
  out[0] = gx / total;
  out[1] = gy / total;
  return out;
}

/**
 * Exact score of the mixture after scaling by `a` and adding N(0, b2·I)
 * noise: component k becomes N(a·μ_k, (a²s_k² + b2) I). With a = √ᾱ and
 * b2 = 1 − ᾱ this is the variance-preserving (DDPM) forward process; a = 1,
 * b2 = σ² gives the variance-exploding one above. Optionally restricted to
 * the components in `only` (a class, for conditional scores).
 */
export function scaledScore(
  mixture: Mixture,
  x: number,
  y: number,
  a: number,
  b2: number,
  out: [number, number] = [0, 0],
  only?: readonly number[],
): [number, number] {
  const n = mixture.components.length;
  let max = -Infinity;
  for (let k = 0; k < n; k++) {
    if (only && !only.includes(k)) continue;
    const c = mixture.components[k];
    const v = a * a * c.s * c.s + b2;
    const dx = x - a * c.x;
    const dy = y - a * c.y;
    const term = Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v);
    if (term > max) max = term;
  }
  let total = 0;
  let gx = 0;
  let gy = 0;
  for (let k = 0; k < n; k++) {
    if (only && !only.includes(k)) continue;
    const c = mixture.components[k];
    const v = a * a * c.s * c.s + b2;
    const dx = x - a * c.x;
    const dy = y - a * c.y;
    const r = Math.exp(Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v) - max);
    total += r;
    gx -= (r * dx) / v;
    gy -= (r * dy) / v;
  }
  out[0] = gx / total;
  out[1] = gy / total;
  return out;
}

/** Log density of the scaled-and-noised mixture (see scaledScore). */
export function scaledLogDensity(mixture: Mixture, x: number, y: number, a: number, b2: number, only?: readonly number[]): number {
  let max = -Infinity;
  const terms: number[] = [];
  mixture.components.forEach((c, k) => {
    if (only && !only.includes(k)) return;
    const v = a * a * c.s * c.s + b2;
    const dx = x - a * c.x;
    const dy = y - a * c.y;
    const term = Math.log(c.weight) - Math.log(2 * Math.PI * v) - (dx * dx + dy * dy) / (2 * v);
    terms.push(term);
    if (term > max) max = term;
  });
  let total = 0;
  for (const term of terms) total += Math.exp(term - max);
  return max + Math.log(total);
}

/** Draws one sample from the mixture (σ = 0). */
export function sampleMixture(mixture: Mixture, rng: Rng): [number, number] {
  let u = rng.next();
  let chosen = mixture.components[mixture.components.length - 1];
  for (const c of mixture.components) {
    u -= c.weight;
    if (u <= 0) {
      chosen = c;
      break;
    }
  }
  return [chosen.x + chosen.s * rng.gaussian(), chosen.y + chosen.s * rng.gaussian()];
}

/**
 * One reverse step of the probability-flow ODE (deterministic, DDIM-like)
 * for the variance-exploding process: dx = -½ d(σ²) ∇log p_σ(x).
 * Moves x from noise level sigma to sigmaNext (< sigma).
 */
export function probabilityFlowStep(
  mixture: Mixture,
  point: [number, number],
  sigma: number,
  sigmaNext: number,
  scratch: [number, number] = [0, 0],
): void {
  score(mixture, point[0], point[1], sigma, scratch);
  const k = 0.5 * (sigma * sigma - sigmaNext * sigmaNext);
  point[0] += k * scratch[0];
  point[1] += k * scratch[1];
}

/** Geometric noise levels from sigmaMax down to sigmaMin, inclusive. */
export function sigmaSchedule(sigmaMax: number, sigmaMin: number, steps: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 1 : i / (steps - 1);
    out.push(sigmaMax * Math.pow(sigmaMin / sigmaMax, t));
  }
  return out;
}
