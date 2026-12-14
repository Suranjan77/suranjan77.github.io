import { createRng } from "@/viz/kit/math/rng";

export const combinedScore = (u: number, c: number, g: number) => u + g * (c - u);

export function scoreTips(y: number, separation: number, variance: number, cls: number, g: number) {
  const right = 1 / (1 + Math.exp(-2 * separation * y / variance));
  const unconditional = (separation * (2 * right - 1) - y) / variance;
  const conditional = ((cls ? separation : -separation) - y) / variance;
  return {unconditional, conditional, combined: combinedScore(unconditional, conditional, g)};
}

const rng = createRng(90);
export const starts = Array.from({length: 48}, () => rng.normal(0, 1.7));

/** Illustrative finite deterministic score flow. The two batch runs share starts and step grid. */
export function guidedFlow(separation: number, cls: number, g: number) {
  return starts.map((start) => {
    let y = start;
    for (let t = 0; t < 12; t++) {
      const variance = 1.8 - 0.1 * t;
      y += 0.15 * scoreTips(y, separation, variance, cls, g).combined;
    }
    return y;
  });
}

export function bins(points: readonly number[]) {
  const left = points.filter((v) => v < -0.5).length;
  const right = points.filter((v) => v > 0.5).length;
  return [left, points.length - left - right, right];
}

export function spread(points: readonly number[]) {
  const mean = points.reduce((sum, v) => sum + v, 0) / points.length;
  return Math.sqrt(points.reduce((sum, v) => sum + (v - mean) ** 2, 0) / points.length);
}
