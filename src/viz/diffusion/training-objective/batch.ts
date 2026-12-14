import { createRng } from "@/viz/kit/math/rng";
import { pixelTerms } from "../forward-noising/pixels";

export interface Draw { clean: number; noise: number; noisy: number; }

export function makeBatch(alpha: number, seed: number, mode: number): Draw[] {
  if (mode) {
    return (mode === 1 ? [1, -1] : [1, 1, 1, -1]).map((noise) => ({
      clean: (1 - noise * Math.sqrt(1 - alpha)) / Math.sqrt(alpha), noise, noisy: 1,
    }));
  }
  const rng = createRng(seed);
  return Array.from({length: 8}, () => {
    const clean = rng.next() > 0.5 ? 1 : -1, noise = rng.gaussian();
    return {clean, noise, noisy: pixelTerms(clean, noise, alpha).value};
  });
}

export function noiseLoss(draw: Draw, weight: number) {
  const prediction = weight * draw.noisy;
  const residual = prediction - draw.noise;
  return {...draw, prediction, residual, loss: residual ** 2, gradient: 2 * residual * draw.noisy};
}

export function batchLoss(batch: readonly Draw[], weight: number) {
  const rows = batch.map((draw) => noiseLoss(draw, weight));
  return {rows, loss: rows.reduce((a, r) => a + r.loss, 0) / rows.length, gradient: rows.reduce((a, r) => a + r.gradient, 0) / rows.length};
}
