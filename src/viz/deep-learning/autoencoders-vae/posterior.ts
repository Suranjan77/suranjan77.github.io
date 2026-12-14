import { createRng } from "@/viz/kit/math/rng";

type Pair = readonly [number, number];

export const glyphNames = ["High horizontal", "Low horizontal", "Left vertical", "Right vertical", "Rising diagonal", "Falling diagonal", "Small ring", "Large ring"];
export const means: readonly Pair[] = [[-1.4, -0.7], [-1.4, 0.7], [1.4, -0.7], [1.4, 0.7], [-0.45, -0.7], [-0.45, 0.7], [0.45, -0.7], [0.45, 0.7]];
const side = 16;

export function decodeGlyph([u, v]: Pair) {
  const angle = (u + 1.4) / 2.8 * Math.PI / 2 + Math.exp(-((u + 0.45) ** 2) / 0.22) * v * 1.1;
  const ringMix = Math.exp(-((u - 0.45) ** 2) / 0.21);
  return Array.from({length: side ** 2}, (_, i) => {
    const x = (i % side - 7.5) / 7.5, y = (Math.floor(i / side) - 7.5) / 7.5;
    const line = Math.abs(x * Math.sin(angle) + y * Math.cos(angle) - v * 0.35);
    const ring = Math.abs(Math.hypot(x, y) - (0.55 + 0.22 * Math.tanh(v)));
    return Math.exp(-((line * (1 - ringMix) + ring * ringMix) ** 2) * 48);
  });
}

export function exemplar(index: number) {
  return decodeGlyph(means[index]).map((v) => Number(v > 0.45));
}

export function posteriorDraw(mu: Pair, sigma: Pair, eps: Pair) {
  const offset: Pair = [sigma[0] * eps[0], sigma[1] * eps[1]];
  const z: Pair = [mu[0] + offset[0], mu[1] + offset[1]];
  const kl = 0.5 * sigma.reduce((s, v, i) => s + mu[i] ** 2 + v ** 2 - 1 - Math.log(v ** 2), 0);
  return {offset, z, kl};
}

export function gaussianPair(seed: number): Pair {
  const rng = createRng(seed);
  return [rng.gaussian(), rng.gaussian()];
}
