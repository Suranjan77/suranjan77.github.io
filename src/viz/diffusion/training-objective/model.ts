/**
 * Diffusion training objective (ε-prediction MSE):
 * Given a noisy point x_t at time t, many different clean origins x₀ could have
 * produced it via x_t = √ᾱ·x₀ + √(1−ᾱ)·ε, each implying a different true noise
 * vector ε_i = (x_t − √ᾱ·x₀_i) / √(1−ᾱ). The MSE-optimal neural predictor
 * ε̂(x_t, t) is their posterior-weighted mean, and the spread around that mean
 * is the irreducible training loss!
 */
import { alphaBar, createDataset, epsHat, scoreAt, type Schedule } from "@/viz/kit/math/diffusion";

export const data = createDataset();

export interface OriginCandidate {
  x0: [number, number];
  eps: [number, number];
  weight: number;
}

export interface CollectorResult {
  candidates: OriginCandidate[];
  meanEps: [number, number];
  irreducibleMse: number;
}

export function collectOrigins(schedule: Schedule, t: number, xt: readonly [number, number]): CollectorResult {
  const a = alphaBar(schedule, t);
  const sa = Math.sqrt(a);
  const sn = Math.max(1e-4, Math.sqrt(1 - a));
  const comps = data.mixture.components;

  const logs = comps.map((c) => {
    const v = a * c.s * c.s + (1 - a);
    const dx = xt[0] - sa * c.x;
    const dy = xt[1] - sa * c.y;
    return Math.log(c.weight) - Math.log(v) - (dx * dx + dy * dy) / (2 * v);
  });
  const maxLog = Math.max(...logs);
  const rawW = logs.map((l) => Math.exp(l - maxLog));
  const sumW = rawW.reduce((p, q) => p + q, 0) || 1;

  const candidates: OriginCandidate[] = comps.map((c, i) => {
    const weight = rawW[i] / sumW;
    const eps: [number, number] = [(xt[0] - sa * c.x) / sn, (xt[1] - sa * c.y) / sn];
    return { x0: [c.x, c.y], eps, weight };
  });

  const score = scoreAt(data.mixture, schedule, t, xt[0], xt[1]);
  const meanEps = epsHat(score, schedule, t);

  let irreducibleMse = 0;
  for (const c of candidates) {
    const dx = c.eps[0] - meanEps[0];
    const dy = c.eps[1] - meanEps[1];
    irreducibleMse += c.weight * (dx * dx + dy * dy);
  }
  return { candidates, meanEps, irreducibleMse };
}
