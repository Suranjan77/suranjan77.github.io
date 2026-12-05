/**
 * Seeded two-dimensional classification data shared by the classical-ML
 * lessons. Points live in roughly [−2.6, 2.6]² so they fit a createPlane()
 * plane with its default ±2.8 limit.
 */
import { createRng } from "@/viz/kit/math/rng";

export interface LabelledPoint {
  x: number;
  y: number;
  /** Class index: 0, 1 or 2. */
  c: number;
}

const LIMIT = 2.6;
const clampToPlane = (v: number) => Math.max(-LIMIT, Math.min(LIMIT, v));

/** Three overlapping Gaussian blobs. */
export function makeBlobs(seed: number, perClass: number, sd = 0.75): LabelledPoint[] {
  const rng = createRng(seed);
  const centres: [number, number][] = [
    [-1.1, 0.9],
    [1.2, 0.8],
    [0, -1.2],
  ];
  const out: LabelledPoint[] = [];
  for (let i = 0; i < perClass; i++) {
    centres.forEach(([cx, cy], c) => out.push({ x: clampToPlane(rng.normal(cx, sd)), y: clampToPlane(rng.normal(cy, sd)), c }));
  }
  return out;
}

/** Two interleaving half-moons, classes 0 and 1. */
export function makeMoons(seed: number, perClass: number, noise = 0.2): LabelledPoint[] {
  const rng = createRng(seed);
  const out: LabelledPoint[] = [];
  for (let i = 0; i < perClass; i++) {
    const a = Math.PI * rng.next();
    out.push({ x: clampToPlane(1.6 * Math.cos(a) - 0.8 + rng.normal(0, noise)), y: clampToPlane(1.6 * Math.sin(a) - 0.4 + rng.normal(0, noise)), c: 0 });
    const b = Math.PI * rng.next();
    out.push({ x: clampToPlane(0.8 - 1.6 * Math.cos(b) + rng.normal(0, noise)), y: clampToPlane(0.4 - 1.6 * Math.sin(b) + rng.normal(0, noise)), c: 1 });
  }
  return out;
}

/** Two Gaussian blobs, classes 0 and 1, `gap` apart along the diagonal. */
export function makeTwoBlobs(seed: number, perClass: number, gap = 2.2, sd = 0.6): LabelledPoint[] {
  const rng = createRng(seed);
  const h = gap / (2 * Math.SQRT2);
  const out: LabelledPoint[] = [];
  for (let i = 0; i < perClass; i++) {
    out.push({ x: clampToPlane(rng.normal(-h, sd)), y: clampToPlane(rng.normal(-h, sd)), c: 0 });
    out.push({ x: clampToPlane(rng.normal(h, sd)), y: clampToPlane(rng.normal(h, sd)), c: 1 });
  }
  return out;
}

/** Fraction of points whose class matches the prediction. */
export function accuracyOf(points: readonly LabelledPoint[], predict: (x: number, y: number) => number): number {
  if (points.length === 0) return 1;
  let right = 0;
  for (const p of points) if (predict(p.x, p.y) === p.c) right++;
  return right / points.length;
}

/** Serialises points to a flat list for URL state: x, y, c, x, y, c, … */
export const flatten = (points: readonly LabelledPoint[]) => points.flatMap((p) => [p.x, p.y, p.c]);
export const unflatten = (values: readonly number[]): LabelledPoint[] =>
  Array.from({ length: Math.floor(values.length / 3) }, (_, i) => ({ x: values[3 * i], y: values[3 * i + 1], c: Math.round(values[3 * i + 2]) }));
