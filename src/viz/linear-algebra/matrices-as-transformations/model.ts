import { apply, det, mul, rotation, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";

export const presets = {
  rotate: { label: "Rotate", matrix: rotation(Math.PI / 6) },
  shear: { label: "Shear", matrix: [1, 1, 0, 1] as Mat2 },
  stretch: { label: "Stretch", matrix: [1.6, 0, 0, 0.6] as Mat2 },
  reflect: { label: "Reflect", matrix: [-1, 0, 0, 1] as Mat2 },
  squash: { label: "Squash", matrix: [1, 0.5, 0.6, 0.3] as Mat2 },
} as const;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

export type Order = "off" | "AB" | "BA";

/** The matrix actually shown: A alone, or composed with B in either order. */
export function composed(a: Mat2, b: Mat2, order: Order): Mat2 {
  if (order === "AB") return mul(a, b);
  if (order === "BA") return mul(b, a);
  return a;
}

/**
 * An asymmetric glyph (a capital F) inside the unit square, so reflections
 * and rotations are visible.
 */
export const glyph: readonly Vec2[] = [
  [0.2, 0.1],
  [0.38, 0.1],
  [0.38, 0.44],
  [0.66, 0.44],
  [0.66, 0.6],
  [0.38, 0.6],
  [0.38, 0.74],
  [0.8, 0.74],
  [0.8, 0.9],
  [0.2, 0.9],
];

export const unitSquare: readonly Vec2[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export const transform = (m: Mat2, points: readonly Vec2[]): Vec2[] => points.map((p) => apply(m, p));

/** Signed area by the shoelace formula (positive when counter-clockwise). */
export function signedArea(points: readonly Vec2[]): number {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    total += x1 * y2 - x2 * y1;
  }
  return total / 2;
}

/** The images of the grid lines x = k and y = k, as segments. */
export function gridImage(m: Mat2, reach = 4, step = 1): [Vec2, Vec2][] {
  const segments: [Vec2, Vec2][] = [];
  for (let k = -reach; k <= reach + 1e-9; k += step) {
    segments.push([apply(m, [k, -reach]), apply(m, [k, reach])]);
    segments.push([apply(m, [-reach, k]), apply(m, [reach, k])]);
  }
  return segments;
}

export function describeDeterminant(m: Mat2): string {
  const d = det(m);
  if (Math.abs(d) < 0.02) return "Space is squashed onto a line (or a point): areas become zero and the map cannot be undone.";
  if (d < 0) return `Areas scale by ${Math.abs(d).toFixed(2)} and orientation flips: the F reads backwards.`;
  return `Areas scale by ${d.toFixed(2)}.`;
}
