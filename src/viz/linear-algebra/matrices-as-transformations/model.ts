import { det3, mul3, rank3, rotationAbout, type Mat3 } from "@/viz/kit/math/mat3";

export const presets = {
  turn: { label: "Turn", matrix: rotationAbout(1, Math.PI / 5) },
  shear: { label: "Shear", matrix: [1, 0.8, 0, 0, 1, 0, 0, 0, 1] as Mat3 },
  stretch: { label: "Stretch", matrix: [1.6, 0, 0, 0, 0.7, 0, 0, 0, 1.2] as Mat3 },
  mirror: { label: "Mirror", matrix: [-1, 0, 0, 0, 1, 0, 0, 0, 1] as Mat3 },
  // Both rows are at right angles to the slabs' normal (−0.6, 1, 0.8), so this crushes space straight across the gap between them.
  flatten: { label: "Flatten", matrix: [1, 0.6, 0, 0, 0.8, -1, 0, 0, 0] as Mat3 },
} as const;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

export type Order = "off" | "AB" | "BA";

/** The matrix actually shown: A alone, or composed with B in either order. */
export function composed(a: Mat3, b: Mat3, order: Order): Mat3 {
  if (order === "AB") return mul3(a, b);
  if (order === "BA") return mul3(b, a);
  return a;
}

/** |det| below this counts as flat. */
export const FLAT = 0.04;

export function describeDeterminant(m: Mat3): string {
  const d = det3(m);
  if (Math.abs(d) < FLAT) {
    const rank = rank3(m, 1e-3);
    const onto = rank >= 2 ? "a plane" : rank === 1 ? "a line" : "a point";
    return `Space is squashed onto ${onto}: volumes become zero and the map cannot be undone.`;
  }
  if (d < 0) return `Volumes scale by ${Math.abs(d).toFixed(2)} and space turns inside out, like a mirror image.`;
  return `Volumes scale by ${d.toFixed(2)}.`;
}
