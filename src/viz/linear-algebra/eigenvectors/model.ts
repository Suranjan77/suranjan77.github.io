import { apply, eig2, rotation, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";

export const STATIONS = 6;
export const DEG = Math.PI / 180;
/** How many directions of the circle the needle field samples. */
export const NEEDLES = 48;

/** The matrices the six states cut with. */
/** I, II and VI: the symmetric S, eigenvalues 3 and 1. */
export const SYMMETRIC: Mat2 = [2, 1, 1, 2];
/** III: the flip, eigenvalues 3 and −1. */
export const FLIP: Mat2 = [1, 2, 2, 1];
/** IV: the shear, one eigen-line only. */
export const SHEAR: Mat2 = [1, 1, 0, 1];
export const TURN_DEG = 40;
/** V: a rotation by 40°, whose eigenvalues are complex. */
export const ROTATED: Mat2 = rotation(TURN_DEG * DEG);

/** The matrix a station cuts with. I, II and VI are the symmetric S. */
export function matrixAt(step: number): Mat2 {
  switch (step) {
    case 2:
      return FLIP;
    case 3:
      return SHEAR;
    case 4:
      return ROTATED;
    default:
      return SYMMETRIC;
  }
}

export const direction = (theta: number): Vec2 => [Math.cos(theta), Math.sin(theta)];

export const PROBE_I = 0;
/** II: the 45° eigen-direction of S, where the probe's needle lies along its spoke. */
export const PROBE_II = 45;

/** The probe's angle as the pull moves it: 0° at I, 45° at II, and held there. */
export function probeAngleAt(p: number): number {
  const leg = Math.max(0, Math.min(1, p * (STATIONS - 1)));
  return PROBE_I + (PROBE_II - PROBE_I) * leg;
}

/** VI: the start vector v₀ of the power iteration, at 100°. */
export const START_DEG = 100;
export const startVector: Vec2 = direction(START_DEG * DEG);

/**
 * Cosine of the angle between v and Av: ±1 means Av is along v (an
 * eigen-direction, with a negative eigenvalue when −1); NaN when Av = 0.
 */
export function alignment(m: Mat2, v: Vec2): number {
  const av = apply(m, v);
  const n = Math.hypot(...av) * Math.hypot(...v);
  return n < 1e-12 ? NaN : (v[0] * av[0] + v[1] * av[1]) / n;
}

export interface Spoke {
  v: Vec2;
  av: Vec2;
  alignment: number;
}

/** Evenly spaced unit vectors and their images: the needle field, Fig. 2. */
export function sweep(m: Mat2, count = NEEDLES): Spoke[] {
  return Array.from({ length: count }, (_, k) => {
    const v = direction((k / count) * Math.PI * 2);
    return { v, av: apply(m, v), alignment: alignment(m, v) };
  });
}

export interface EigenLine {
  /** A unit vector along the line. */
  v: Vec2;
  /** Its eigenvalue: the factor the line is stretched by. */
  lambda: number;
}

/**
 * The eigen-lines to rule through O: one per distinct real eigenvalue, largest
 * |λ| first. A shear has one and a rotation none.
 */
export function eigenLines(m: Mat2): EigenLine[] {
  const e = eig2(m);
  if (e.kind === "complex") return [];
  const [v1, v2] = e.vectors;
  const cross = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]);
  const same = Math.abs(e.values[0] - e.values[1]) < 1e-9 || cross < 1e-9;
  return same ? [{ v: v1, lambda: e.values[0] }] : [{ v: v1, lambda: e.values[0] }, { v: v2, lambda: e.values[1] }];
}

export interface Iterate {
  v: Vec2;
  /** v·Av: the Rayleigh quotient, which tends to the dominant eigenvalue. */
  rayleigh: number;
}

/** Power iteration: v ← Av / ‖Av‖, starting from v0. */
export function powerIteration(m: Mat2, v0: Vec2, steps: number): Iterate[] {
  const out: Iterate[] = [];
  let v: Vec2 = normalise(v0);
  for (let k = 0; k <= steps; k++) {
    const av = apply(m, v);
    out.push({ v, rayleigh: v[0] * av[0] + v[1] * av[1] });
    const n = Math.hypot(...av);
    if (n < 1e-12) break;
    v = [av[0] / n, av[1] / n];
  }
  return out;
}

export function normalise(v: Vec2): Vec2 {
  const n = Math.hypot(...v);
  return n === 0 ? [1, 0] : [v[0] / n, v[1] / n];
}

/** The unsigned angle in degrees between the lines through a and b (0..90). */
export function lineAngle(a: Vec2, b: Vec2): number {
  const c = Math.abs(a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
  return (Math.acos(Math.min(1, c)) * 180) / Math.PI;
}

export const presets = {
  symmetric: { label: "Symmetric", matrix: [1.6, 0.6, 0.6, 0.9] as Mat2 },
  general: { label: "General", matrix: [1.5, 0.7, 0.3, 1] as Mat2 },
  flip: { label: "One negative λ", matrix: [0.4, 1.2, 1.1, -0.3] as Mat2 },
  shear: { label: "Shear", matrix: [1, 0.9, 0, 1] as Mat2 },
  rotation: { label: "Rotation", matrix: [0.8, -0.9, 0.9, 0.8] as Mat2 },
} as const;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];
export const experimentMatrices: readonly Mat2[] = [
  [2, 0, 0, -1], [2, 0, 0, 0], SHEAR, [0, -1, 1, 0], [3, 0, 0, 3],
];

export function probeDirection(degrees: number): Vec2 {
  if (degrees === 0) return [1, 0];
  if (degrees === 90) return [0, 1];
  if (degrees === 180) return [-1, 0];
  return direction(degrees * DEG);
}

export function probeImage(matrix: Mat2, v: Vec2) {
  const image = apply(matrix, v);
  const along = v[0] * image[0] + v[1] * image[1];
  const across = v[0] * image[1] - v[1] * image[0];
  const parallel: Vec2 = [along * v[0], along * v[1]];
  return { image, along, across, parallel };
}
