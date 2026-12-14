// draw-witness.ts — the contour-crossing witness: an inset magnifying the map four times round
// the pin, contour and needle drawn large, their right angle squared with a carved corner mark
// exactly as a surveyor squares a corner. Pure: maths in, strokes into a B.Ink; no canvas, no
// DOM, no clock. The scene recuts it on every pin move — the arm never touches this board, for
// the needle is ∇f and not the arm — clipping the map's own static contour loops, never
// recomputing them.

import { B, borderInk } from "@/viz/plate/engine/index.js";
import { grad, type Level, type Pt } from "./model";
import { SHEET } from "./sheet";

/** Four times the map's scale — an exact double, four being a power of two. The patch shows
 *  ≈ 0.592 × 0.362 units round the pin: mid-slope contour spacing (≈ 0.13 units where
 *  |∇f| ≈ 3.75) fits with room to spare, and at the origin levels 0 and ±0.5 all cross. */
const WIT_MAG = 4;
/** The needle's fixed lengths in pixels — head uphill along ∇f, tail down the fall line. Fixed
 *  by design: the witness's job is the right angle, not magnitude; steepness lives on the
 *  map's hachures and the ledger's plumb. */
const HEAD_LEN = 90;
const TAIL_LEN = 45;
/** The square's side in pixels — the surveyor's corner mark straddling the crossing. */
const SIDE = 26;
/** Mirrors C5's contour weight (CONTOUR_W = 0.7, swell false) so the inset's lines are the
 *  map's lines, only larger. CONTOUR_W is module-private in draw-map.ts, hence mirrored. */
const CONTOUR_W = 0.7;
/** Below this steepness there is no uphill direction to point at: on flat ground — where ∇f is
 *  exactly [0, 0] at the summit and pit — the needle and its square are not drawn. */
const FLAT = 1e-9;

type Rect = readonly [number, number, number, number];

/** The witness's geometry for a pin at p: the patch's centre and scale, the needle's tail and
 *  head in screen coordinates (null on flat ground), the square's three corners (likewise),
 *  and every contour segment clipped to the board. All doubles — the centre alone is exact by
 *  construction (1590, 857.5 for the frozen rect). */
export interface WitnessCut {
  center: [number, number];
  /** Pixels per math unit — SHEET.scale × WIT_MAG, exactly. */
  scale: number;
  /** Tail first, head second; null where there is no uphill to point at. */
  needle: [[number, number], [number, number]] | null;
  /** Three corners: near-along-needle, far corner, near-along-tangent. Null with the needle. */
  square: [[number, number], [number, number], [number, number]] | null;
  /** Clipped segments of the map's contour loops, screen coordinates. */
  contours: [number, number][][];
}

/** Clip one segment to the rect (Liang–Barsky): per-axis slab in, t-range narrowed,
 *  parallel-and-outside rejected. Endpoints land on the boundary within float noise — the
 *  tests allow a micron of slack, never more. */
function clipSeg(a: readonly [number, number], b: readonly [number, number], r: Rect): [number, number][] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  for (let axis = 0; axis < 2; axis++) {
    const p0 = axis === 0 ? a[0] : a[1];
    const d = axis === 0 ? dx : dy;
    const lo = axis === 0 ? r[0] : r[1];
    const hi = axis === 0 ? r[2] : r[3];
    if (d === 0) {
      if (p0 < lo || p0 > hi) return null; // parallel to this slab and outside it
      continue;
    }
    let tA = (lo - p0) / d;
    let tB = (hi - p0) / d;
    if (tA > tB) [tA, tB] = [tB, tA];
    t0 = Math.max(t0, tA);
    t1 = Math.min(t1, tB);
    if (t0 > t1) return null;
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
}

/** One witness: the patch centres on the board's middle, the needle runs through it along
 *  ∇f's screen direction (the sheet's y-flip: [gx, −gy]/m), the square straddles the crossing
 *  with its tangent t = [ûy, −ûx] a deterministic quarter-turn from the needle, and the map's
 *  static contour loops are transformed about the pin and clipped to the board. */
export function witnessCut(rect: Rect, p: Pt, levels: Level[]): WitnessCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const center: [number, number] = [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2];
  const scale = SHEET.scale * WIT_MAG;
  let needle: WitnessCut["needle"] = null;
  let square: WitnessCut["square"] = null;
  if (m >= FLAT) {
    const ux = g[0] / m;
    const uy = -g[1] / m; // the sheet's convention: math y up, screen y down
    needle = [
      [center[0] - TAIL_LEN * ux, center[1] - TAIL_LEN * uy],
      [center[0] + HEAD_LEN * ux, center[1] + HEAD_LEN * uy],
    ];
    const tx = uy;
    const ty = -ux;
    square = [
      [center[0] + SIDE * ux, center[1] + SIDE * uy],
      [center[0] + SIDE * (ux + tx), center[1] + SIDE * (uy + ty)],
      [center[0] + SIDE * tx, center[1] + SIDE * ty],
    ];
  }
  const inner: Rect = [rect[0] + 13, rect[1] + 13, rect[2] - 13, rect[3] - 13];
  const contours: [number, number][][] = [];
  for (const level of levels) {
    for (const loop of level.loops) {
      for (let i = 0; i + 1 < loop.length; i++) {
        const a: [number, number] = [center[0] + (loop[i][0] - p.x) * scale, center[1] - (loop[i][1] - p.y) * scale];
        const b: [number, number] = [center[0] + (loop[i + 1][0] - p.x) * scale, center[1] - (loop[i + 1][1] - p.y) * scale];
        const seg = clipSeg(a, b, inner);
        if (seg) contours.push(seg);
      }
    }
  }
  return { center, scale, needle, square, contours };
}

/** The whole witness into one ink: the ruled frame, the clipped contours at the map's own
 *  weight in the map's own group, then the needle and the square back in "main" — the square
 *  last so its mark sits crisp on the crossing. groups() is ["main", "contour"], in
 *  first-appearance order; the contour count varies with the ground, the other four strokes
 *  are the fixed ones (frame 2, needle 1, square 1). */
export function drawWitness(ink: B.Ink, rect: Rect, p: Pt, levels: Level[]): void {
  const c = witnessCut(rect, p, levels);
  borderInk(ink, [rect[0], rect[1], rect[2], rect[3]]);
  ink.group("contour");
  for (const seg of c.contours) B.stroke(ink, seg, CONTOUR_W, { swell: false });
  ink.group("main");
  if (c.needle) B.stroke(ink, c.needle, 2.0);
  if (c.square) B.stroke(ink, c.square, 1.0, { swell: false });
}
