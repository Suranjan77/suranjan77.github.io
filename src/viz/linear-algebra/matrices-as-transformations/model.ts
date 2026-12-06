import { det, mul, rotation, type Mat2 } from "@/viz/kit/math/mat2";
import { BAND_NORMAL } from "./data";

export const presets = {
  turn: { label: "Turn", matrix: rotation(Math.PI / 4) },
  shear: { label: "Shear", matrix: [1, 0.85, 0, 1] as Mat2 },
  stretch: { label: "Stretch", matrix: [1.6, 0, 0, 0.75] as Mat2 },
  mirror: { label: "Mirror", matrix: [-1, 0, 0, 1] as Mat2 },
  // Crushes straight across the slanted bands' gap onto one 1D line (det = 0).
  flatten: {
    label: "Flatten",
    matrix: [
      -BAND_NORMAL[1] * -BAND_NORMAL[1],
      -BAND_NORMAL[1] * BAND_NORMAL[0],
      BAND_NORMAL[0] * -BAND_NORMAL[1],
      BAND_NORMAL[0] * BAND_NORMAL[0],
    ] as Mat2,
  },
} as const;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

export type Order = "off" | "AB" | "BA";

/** The 2×2 map actually shown: A alone, or composed with B in either order. */
export function composed(a: Mat2, b: Mat2, order: Order): Mat2 {
  if (order === "AB") return mul(a, b);
  if (order === "BA") return mul(b, a);
  return a;
}

/** |det| below this counts as flat (collapsed to a 1D caustic line). */
export const FLAT = 0.05;

export function describeDeterminant(m: Mat2): string {
  const d = det(m);
  if (Math.abs(d) < FLAT) {
    return "Space collapses onto a blazing 1D caustic line: area is zero and the map cannot be undone.";
  }
  if (d < 0) {
    return `Areas scale by ${Math.abs(d).toFixed(2)} and orientation flips into a mirror image.`;
  }
  return `Areas scale by ${d.toFixed(2)}, so surface brightness scales by ${(1 / d).toFixed(2)}.`;
}
