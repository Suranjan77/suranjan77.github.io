// draw-stems.ts — the stems' picture: one rod per heap, rising from its crown, its length the
// heap's chance under the hung sieve. Pure: strokes into a B.Ink, no canvas, no DOM, no clock.
// The scene maps values to pixels (its xForMu) and hands each rod over; this module owns the
// anchors, the scale and the detent rule.

import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { nearestMeshIndex } from "./draw-rack";
import { AXIS_TOP, MOUND, SACK } from "./draw-floor";
import { logDensity } from "./model";

/** Pixels per unit density. Pinned so the densest rod any setting can draw — K · peak(σmin) =
 *  498.68 px — stays under the belly's shallowest clearance (500): no rod pierces the sieve,
 *  at any carriage place, at any mesh. */
export const STEM_K = 500;

/** A slender rod — between the lattice strands (0.8) and the axis ticks (1.0). */
export const STEM_W = 0.9;

/** The anchors — P84's crowns, and the called sack's mouth top. Exact integers off its exports:
 *  the mound rises h 28 above the band line; the sack's mouth ellipse centres 121 above it
 *  with ry 7, so its top is 900 − 121 − 7. */
export const CROWN_Y = AXIS_TOP - MOUND.h;            // 872
export const SACK_BASE_Y = AXIS_TOP - 121 - SACK.ry;  // 772

/** The hung mesh's σ — the same nearest-detent rule the lattice follows (P85), so the rods and
 *  the weave coarsen together. Ties keep the finer mesh. */
export function hungSigma(sigma: number): number {
  return MESHES[nearestMeshIndex(sigma)];
}

/** The rod's length — its heap's chance under the sieve, K px per unit density. Absolute, not
 *  peak-normalised: a coarse mesh must visibly thin every stem (step 2), and normalising would
 *  make all five meshes look alike at the carriage's centre. σ ≤ 0 prices as −Infinity, so the
 *  length is 0 — the guard in drawStem keeps it from ever drawing. */
export function stemLength(v: number, mu: number, sigma: number): number {
  return STEM_K * Math.exp(logDensity(v, mu, sigma));
}

/** One rod — from (x, baseY) straight up. A zero chance draws nothing; and stroke's default
 *  taper of 16 fades rods shorter than ~16 px to nothing on their own — the fine mesh's
 *  vanishing tails are the engraver's hand, not a clip. */
export function drawStem(ink: B.Ink, x: number, baseY: number, len: number): void {
  if (!(len > 0)) return;
  B.stroke(ink, [[x, baseY], [x, baseY - len]], STEM_W);
}
