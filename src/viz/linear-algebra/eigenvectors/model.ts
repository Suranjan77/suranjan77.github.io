import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";

export const presets = {
  symmetric: { label: "Symmetric", matrix: [1.6, 0.6, 0.6, 0.9] as Mat2 },
  general: { label: "General", matrix: [1.5, 0.7, 0.3, 1] as Mat2 },
  flip: { label: "One negative λ", matrix: [0.4, 1.2, 1.1, -0.3] as Mat2 },
  shear: { label: "Shear", matrix: [1, 0.9, 0, 1] as Mat2 },
  rotation: { label: "Rotation", matrix: [0.8, -0.9, 0.9, 0.8] as Mat2 },
} as const;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

export const direction = (theta: number): Vec2 => [Math.cos(theta), Math.sin(theta)];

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

/** Evenly spaced unit vectors and their images: the circle-to-ellipse picture. */
export function sweep(m: Mat2, count = 48): Spoke[] {
  return Array.from({ length: count }, (_, k) => {
    const v = direction((k / count) * Math.PI * 2);
    return { v, av: apply(m, v), alignment: alignment(m, v) };
  });
}

export interface Iterate {
  v: Vec2;
  /** v·Av: the Rayleigh quotient, which tends to the dominant eigenvalue. */
  rayleigh: number;
}

/** Power iteration: v ← Av / ‖Av‖, starting from v₀. */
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
