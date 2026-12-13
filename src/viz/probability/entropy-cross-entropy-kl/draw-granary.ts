// draw-granary.ts — the granary's picture: floor, gallery, sack bodies and mouths as static
// cuts; the grain stipple recut from the handles' own ys. Pure: strokes into a B.Ink, no
// canvas, no DOM, no clock (polyPath is the scene's Path2D helper for the Wash).

import { B } from "@/viz/plate/engine/index.js";

type Rect = readonly [number, number, number, number];
export type Pt = [number, number];

/** One row's sack shape. `off` is the left side, bottom → mouth line, relative to
 *  (sx, bottom); the right side mirrors it. `hw` is the grain's half-width — inside the
 *  walls at every height. The mouth ellipse sits 6 above the mouth line. */
export interface SackSpec {
  bottom: number;
  mouth: number;
  rx: number;
  ry: number;
  hw: number;
  off: readonly (readonly [number, number])[];
}

/** Truth sacks on the granary floor: band [560, 900], body bottom 898, mouth line 536. */
export const TRUTH_SACK: SackSpec = {
  bottom: 898, mouth: 536, rx: 54, ry: 14, hw: 56,
  off: [[-62, 0], [-84, -158], [-60, -338], [-54, -362]],
};
/** Belief sacks in the mezzanine gallery: band [160, 310], body bottom 312, mouth line 152. */
export const BELIEF_SACK: SackSpec = {
  bottom: 312, mouth: 152, rx: 52, ry: 12, hw: 52,
  off: [[-58, 0], [-74, -68], [-58, -140], [-52, -160]],
};

/** The straw cloth — the Wash colour under the ink. Colour is context; stipple is the number. */
export const CLOTH = "#d9a94e";

export function sackBody(sx: number, s: SackSpec): Pt[] {
  const left = s.off.map(([dx, dy]) => [sx + dx, s.bottom + dy] as Pt);
  const right = [...s.off].reverse().map(([dx, dy]) => [sx - dx, s.bottom + dy] as Pt);
  return [...left, ...right];
}

export function sackMouth(sx: number, s: SackSpec): [number, number][] {
  return B.ellipsePts(sx, s.mouth - 6, s.rx, s.ry) as [number, number][];
}

/** A closed Path2D through the points — the Wash's region for one sack body. */
export function polyPath(pts: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

export function floorPts(rect: Rect): Pt[] {
  return [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]];
}
export function galleryPts(rect: Rect): Pt[] {
  return floorPts(rect); // the gallery is a rect too — one helper, two callers
}

/** The swept-earth floor: hairline frame (run 0 — no pinch) and a sparse stipple tooth. */
export function drawFloor(ink: B.Ink, rect: Rect): void {
  const pts = floorPts(rect);
  B.outline(ink, pts, { w: 1.1, run: 0 });
  B.stipple(ink, [pts], { density: 0.0035, r: 0.55, seed: 17 });
}

/** The plank gallery: hairline frame, the heavier front edge (the plank's face), tooth. */
export function drawGallery(ink: B.Ink, rect: Rect): void {
  const pts = galleryPts(rect);
  B.outline(ink, pts, { w: 1.1, run: 0 });
  B.stroke(ink, [[rect[0], rect[3]], [rect[2], rect[3]]], 2.4, { swell: false });
  B.stipple(ink, [pts], { density: 0.006, r: 0.5, seed: 23 });
}

/** One row's grain: stipple from ib up to each surface, plus the surface line. Surfaces are
 *  the handles' own ys. A surface at or below ib (the floor share) draws nothing — the sack
 *  reads empty, honestly. Stipple is RNG-seeded: the same input rebuilds the same dots. */
export function drawGrain(ink: B.Ink, xs: readonly number[], surfaces: readonly number[], bottom: number, hw: number): void {
  const ib = bottom - 6;
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i], yf = surfaces[i];
    if (yf >= ib) continue;
    const poly: Pt[] = [[sx - hw, ib], [sx + hw, ib], [sx + hw, yf], [sx - hw, yf]];
    B.stipple(ink, [poly], { density: 0.015, r: 0.7, seed: 13, thr: 0.25 });
    B.stroke(ink, [[sx - hw, yf], [sx + hw, yf]], 1.2);
  }
}
