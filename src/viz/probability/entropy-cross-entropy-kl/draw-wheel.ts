// draw-wheel.ts — the transfer wheel's picture: a brass handwheel with its feed-chute, cut
// in the engraver's lines. Pure: strokes into a B.Ink and plain geometry — no canvas, no DOM,
// no clock, no spring. The grip that rides the dial is drawn by the scene each frame (it
// follows the spring); the brass face is the scene's Wash under these lines.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** The frozen anchor — LAYOUT.wheel: centre and radius, world units. Pinned here too so the
 *  picture and the layout cannot drift apart unnoticed (the test below holds the pair). */
export const WHEEL_C: readonly [number, number] = [1500, 760];
export const WHEEL_R = 80;

/** The rim reads as a band between two circles; the brass face tucks inside the inner rim. */
export const RIM_OUTER = 84;
export const RIM_INNER = 75;
export const FACE_R = RIM_INNER - 2; // the Wash disc: 73, a hair inside the inner rim's line
export const HUB_R = 9;
export const SPOKES = 6;

/** Brass — aged, a shade under the sacks' straw cloth (`#d9a94e`) so the two never read alike. */
export const BRASS = "#ab8a33";

/** The feed-chute hangs from the handle's circle and widens to its mouth below: top corners
 *  computed ON r = WHEEL_R (so they sit on it exactly), the mouth 8 px wider each side. The
 *  mouth at y 922 clears the engraved label's baseline (962) and the caption's top (1000). */
export const CHUTE_TOP_Y = 830;
export const CHUTE_MOUTH_Y = 922;
const MOUTH_FLARE = 8;

/** The engraved label under the wheel, centred on the chute's axis. */
export const LABEL_POS: readonly [number, number] = [1500, 962];

/** A full circle's points — n = 64, the engine's default resolution. */
const circle = (cx: number, cy: number, r: number): Pt[] => B.ellipsePts(cx, cy, r, r) as Pt[];

/** The chute's two walls: each an open polyline from its corner on the handle's circle down
 *  to a flared mouth. ~92 px long — the default taper (16) thins both ends cleanly. */
export function chuteWalls(): [Pt[], Pt[]] {
  const dy = CHUTE_TOP_Y - WHEEL_C[1];                  // 70 below centre
  const dx = Math.sqrt(WHEEL_R * WHEEL_R - dy * dy);    // √(80² − 70²) = √1500 ≈ 38.73
  return [
    [[WHEEL_C[0] - dx, CHUTE_TOP_Y], [WHEEL_C[0] - dx - MOUTH_FLARE, CHUTE_MOUTH_Y]],
    [[WHEEL_C[0] + dx, CHUTE_TOP_Y], [WHEEL_C[0] + dx + MOUTH_FLARE, CHUTE_MOUTH_Y]],
  ];
}

/** The whole wheel picture: chute first so the rim's lines cut over its tops (the chute tucks
 *  under the wheel), then rim band, six spokes, hub and axle. World units, cut once, refit-safe. */
export function drawWheel(ink: B.Ink): void {
  const [cx, cy] = WHEEL_C;
  const [left, right] = chuteWalls();
  B.stroke(ink, left, 1.5);
  B.stroke(ink, right, 1.5);
  // Ground the chute mouth onto a horizontal catch-trough rim so it never terminates mid-air.
  B.stroke(ink, [[left[1][0] - 10, CHUTE_MOUTH_Y], [right[1][0] + 10, CHUTE_MOUTH_Y]], 1.6);
  B.outline(ink, circle(cx, cy, RIM_OUTER), { w: 1.8, run: 0 });
  B.outline(ink, circle(cx, cy, RIM_INNER), { w: 1.4, run: 0 });
  for (let i = 0; i < SPOKES; i++) {
    const a = (i * Math.PI * 2) / SPOKES;
    B.stroke(ink, [[cx + Math.cos(a) * HUB_R, cy + Math.sin(a) * HUB_R],
                   [cx + Math.cos(a) * RIM_INNER, cy + Math.sin(a) * RIM_INNER]], 1.3);
  }
  B.outline(ink, circle(cx, cy, HUB_R), { w: 1.4, run: 0 });
  ink.dot(cx, cy, 2.4); // the axle
}
