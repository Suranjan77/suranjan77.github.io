// draw-floor.ts — the yard's floor picture: the ruled axis band and its integer ticks, the
// stippled mounds at each sample value, and the stray sack that waits off-axis until the
// lever calls it in. Pure: strokes into a B.Ink, no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** One data heap — a rounded stippled mound standing on the axis band's top line (y 900).
 *  hw is the half-width at the ground, sh/shy the shoulder, h rises to the crown. P86 hangs
 *  stems off the crowns; these numbers are its input. The outline closes by default, so each
 *  mound's base chord lies exactly along the band's top line. */
export const MOUND = { hw: 15, sh: 7, shy: 14, h: 28 } as const;
export const AXIS_TOP = 900;

/** The ruled axis band: hairline frame (run 0) plus a tick at every integer μ, x = 200 +
 *  (μ + 4)·150. The labels are canvas lettering — the scene engraves them (see AXIS_LABELS). */
export function drawAxis(ink: B.Ink, band: readonly number[]): void {
  const pts: Pt[] = [[band[0], band[1]], [band[2], band[1]], [band[2], band[3]], [band[0], band[3]]];
  B.outline(ink, pts, { w: 1.1, run: 0 });
  for (let mu = -4; mu <= 6; mu++) {
    const x = 200 + (mu + 4) * 150;
    // taper must fit the tick — a 12 px stroke under the default taper of 16 vanishes.
    B.stroke(ink, [[x, band[1]], [x, band[1] + 12]], 1.0, { taper: 3 });
  }
}

/** The tick xs — every integer μ from −4 to 6. Pinned exactly; the scene's labels sit on the
 *  even ones. */
export function tickXs(): readonly number[] {
  return Array.from({ length: 11 }, (_, k) => 200 + k * 150);
}

/** One mound — ground-left, shoulder, crown, shoulder, ground-right; `outline` closes it, and
 *  the base chord lies exactly along the band's top line. */
export function moundPoly(x: number): Pt[] {
  return [
    [x - MOUND.hw, AXIS_TOP], [x - MOUND.sh, AXIS_TOP - MOUND.shy],
    [x, AXIS_TOP - MOUND.h],
    [x + MOUND.sh, AXIS_TOP - MOUND.shy], [x + MOUND.hw, AXIS_TOP],
  ];
}

export function drawMounds(ink: B.Ink, xs: readonly number[]): void {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    B.outline(ink, moundPoly(x), { w: 1.2 });
    B.stipple(ink, [moundPoly(x)], { density: 0.05, r: 0.7, seed: 3 + i, thr: 0.25 });
  }
}

/** The stray sack — the outlier at 4.6 given a body of its own. Offsets are relative to the
 *  base centre (cx, by); the mouth ellipse straddles the mouth line 6 above it. Half-width 48
 *  is pinned by clearances: called in at 1490 the right shoulder reaches 1538 (map inset's
 *  left edge is 1540); waiting at (1770, 1024) the body spans 1722…1818 (border right 1850). */
export const SACK = {
  off: [[-36, 0], [-48, -52], [-34, -96], [-30, -115]] as readonly (readonly [number, number])[],
  rx: 22, ry: 7,
} as const;

export function sackBody(cx: number, by: number): Pt[] {
  const left = SACK.off.map(([dx, dy]) => [cx + dx, by + dy] as Pt);
  const right = [...SACK.off].reverse().map(([dx, dy]) => [cx - dx, by + dy] as Pt);
  return [...left, ...right];
}

export function sackMouth(cx: number, by: number): [number, number][] {
  return B.ellipsePts(cx, by - 121, SACK.rx, SACK.ry) as [number, number][]; // centre 6 above the mouth line (by − 115)
}

/** Where the sack waits until called in — the design's (1770, 880) has no room (it lies inside
 *  the map inset); the same right-hand corner under the map's foot, grounded on a patch. */
export const WAIT_AT: readonly [number, number] = [1770, 1024];
/** Where it stands when called in — xForMu(4.6), integer-exact, on the band's top line. */
export const CALLED_X = 1490;

export function drawWaitingSack(ink: B.Ink): void {
  const [cx, by] = WAIT_AT;
  // the ground patch — a stipple ellipsis at the border's foot, no outline
  B.stipple(ink, [B.ellipsePts(cx, by, 52, 5)], { density: 0.04, r: 0.6, seed: 31, thr: 0.2 });
  B.outline(ink, sackBody(cx, by), { w: 1.5 });
  B.stipple(ink, [sackBody(cx, by)], { density: 0.016, r: 0.7, seed: 29, thr: 0.25 });
  B.outline(ink, sackMouth(cx, by), { w: 1.2, run: 0 });
}

/** The called-in sack — stood on the band's top line at the outlier's value, grain within. */
export function drawCalledSack(ink: B.Ink): void {
  const cx = CALLED_X, by = AXIS_TOP;
  B.outline(ink, sackBody(cx, by), { w: 1.5 });
  B.stipple(ink, [sackBody(cx, by)], { density: 0.016, r: 0.7, seed: 29, thr: 0.25 });
  B.outline(ink, sackMouth(cx, by), { w: 1.2, run: 0 });
}
