/**
 * Classifier-free guidance on labelled 2D data with exact scores:
 * guided score = (1 + w)·s(x | c) − w·s(x). w = −1 is unconditional,
 * w = 0 conditional, w > 0 pushes past the condition.
 */
import { classComponents, createDataset, nearestComponent, sample } from "@/viz/kit/math/diffusion";
import { createRng } from "@/viz/kit/math/rng";

export const data = createDataset();
export const STEPS = 40;

export function noiseStarts(n: number, seed: number): [number, number][] {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => [rng.gaussian(), rng.gaussian()]);
}

export function guidedSamples(starts: readonly [number, number][], cls: number, w: number, steps = STEPS): [number, number][] {
  const only = classComponents(data, cls);
  return sample(data.mixture, starts, { schedule: "cosine", steps, sampler: "ddim", only, guidance: w });
}

export interface GuidanceStats {
  /** Fraction of samples nearest the chosen class. */
  inClass: number;
  /** Fraction of the class's components with at least one sample nearby. */
  coverage: number;
  /** Fraction of samples further than `radius` from any data. */
  offData: number;
  /** Mean distance from each sample to the nearest data component. */
  meanGap: number;
}

export function stats(points: readonly [number, number][], cls: number, radius = 0.22): GuidanceStats {
  const comps = classComponents(data, cls);
  const hit = new Set<number>();
  let inClass = 0;
  let off = 0;
  let gap = 0;
  for (const [x, y] of points) {
    const { index, distance } = nearestComponent(data.mixture, x, y);
    if (data.classOf[index] === cls) inClass++;
    if (distance > radius) off++;
    else if (data.classOf[index] === cls) hit.add(index);
    gap += distance;
  }
  const n = points.length;
  return { inClass: inClass / n, coverage: hit.size / comps.length, offData: off / n, meanGap: gap / n };
}
