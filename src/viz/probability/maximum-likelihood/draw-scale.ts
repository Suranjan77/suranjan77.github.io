// draw-scale.ts — the balance's picture: a stone plinth, a post, and a beam with two hanging
// pans that tips with the day's shortfall in nats. Pure: strokes into a B.Ink, no canvas, no
// DOM, no clock. The face number is engraved by the scene (engraveText needs a ctx); this
// module owns the geometry, the tilt rule and the label format.

import { B } from "@/viz/plate/engine/index.js";

/** The instrument's pins — every part inside LAYOUT.balance [1690, 380, 1840, 570]. */
export const BALANCE = {
  cx: 1765,        // the post and boss — the box's centre
  pivotY: 430,     // where the beam pivots
  plinthTop: 548,  // the stone's top, where the post stands
  baseY: 570,      // the layout line the stone rests on
  footHalf: 55,    // the stone's half-width at its foot
  topHalf: 34,     // the stone's half-width under the post
  half: 56,        // the beam's half-length — level pans reach x 1692…1838
  chain: 24,       // the hanging chains
  panRx: 17,       // the pans' rim radii — shallow dishes, seen edge-on
  panRy: 5,
};

/** Where the face number is engraved — mid-stone; at size 12 the glyphs sit inside the plinth,
 *  which is 96.6 px wide at this baseline (printer). */
export const FACE_X = BALANCE.cx;
export const FACE_Y = 563;

/** The tilt rule. Level at the day's best, 6° per nat of shortfall, hard stop at 24°: past the
 *  stop the engraved face carries the exact loss. 6° puts P81's stub crossings — 3.15 and 5.09
 *  nats (printer) — at 18.9° and the stop, while the arrival state's 0.08-nat shortfall tips
 *  half a pixel at the rim: level. */
export const TILT_DEG_PER_NAT = 6;
export const MAX_TILT_DEG = 24;

/** The shortfall — nats below the day's best log-likelihood. The reference is a maximum, so the
 *  difference can only go negative through float noise; clamped to zero. */
export function balanceShortfall(ll: number, llRef: number): number {
  return Math.max(llRef - ll, 0);
}

/** The beam's tilt in degrees — level at zero shortfall, pinned at the stop. */
export function tiltDeg(shortfall: number): number {
  return Math.min(Math.max(shortfall, 0) * TILT_DEG_PER_NAT, MAX_TILT_DEG);
}

/** The face label — the log-sum itself in nats, two decimals. ASCII minus, as toFixed gives it;
 *  the plate's lettering carries it (P66's footnotes did the same). */
export function faceLabel(ll: number): string {
  return `${ll.toFixed(2)} nats`;
}

/** The whole instrument. `ll` is the setting's log-sum under the hung sieve, `llRef` the day's
 *  best; the right end of the beam sinks with the shortfall ("the whole scale tips down", P82).
 *  Chains hang plumb whatever the tilt; the pans are empty — what is weighed is a log-sum. */
export function drawBalance(ink: B.Ink, ll: number, llRef: number): void {
  const theta = (tiltDeg(balanceShortfall(ll, llRef)) * Math.PI) / 180;
  const { cx, pivotY, plinthTop, baseY, footHalf, topHalf, half, chain, panRx, panRy } = BALANCE;
  B.outline(ink, [[cx - footHalf, baseY], [cx + footHalf, baseY], [cx + topHalf, plinthTop], [cx - topHalf, plinthTop]], { w: 1.4 });
  B.stroke(ink, [[cx, plinthTop], [cx, pivotY]], 3.0);                          // the post
  B.stroke(ink, [[cx - 22, pivotY], [cx + 22, pivotY]], 1.0, { taper: 4 });     // the level mark
  ink.dot(cx, pivotY, 4.5);                                                     // the boss
  const ex = half * Math.cos(theta), ey = half * Math.sin(theta);
  B.stroke(ink, [[cx - ex, pivotY - ey], [cx + ex, pivotY + ey]], 2.2);         // the beam
  for (const s of [-1, 1]) {
    const x = cx + s * ex, y = pivotY + s * ey;
    B.stroke(ink, [[x, y], [x, y + chain]], 0.8, { taper: 3 });                 // plumb chains
    B.outline(ink, B.ellipsePts(x, y + chain + panRy, panRx, panRy), { w: 1.2 });
  }
}
