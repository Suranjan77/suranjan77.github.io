// draw-walls.ts — the question walls: low coursed-rubble walls in the four gaps between the
// sack columns, cut heavier where q separates its two neighbours. Pure: strokes into a
// B.Ink, no canvas, no DOM, no clock. The scene recuts on every q emit and gates on the
// step; the walls are illustration, the separations are the content.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** The wall's place on the floor: low, standing on the front apron below the sacks'
 *  body lines (898 / 312), inside the floor rect with room to spare. */
export const WALL_TOP = 858;
export const WALL_BASE = 930;
export const WALL_HW = 26;
const COURSE_H = 12; // six courses of 12 px from top to base

/** Gap centres: midpoints between adjacent sack columns — 400, 600, 800, 1000 for XS. */
export function wallXs(xs: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < xs.length; i++) out.push((xs[i] + xs[i + 1]) / 2);
  return out;
}

/** How strongly q separates two neighbours — the wall's own reason to be cut heavy. */
export const separation = (q: readonly number[], i: number) => Math.abs(q[i] - q[i + 1]);

export interface WallCut {
  rect: Pt[];
  courses: [Pt, Pt][];
  joints: [Pt, Pt][];
}

/** One wall's geometry at gap centre cx: the rect, the course lines, the staggered joint
 *  ticks (running bond — even courses offset half a tick from the odd ones). */
export function wallCut(cx: number): WallCut {
  const rect: Pt[] = [
    [cx - WALL_HW, WALL_TOP], [cx + WALL_HW, WALL_TOP],
    [cx + WALL_HW, WALL_BASE], [cx - WALL_HW, WALL_BASE],
  ];
  const courses: [Pt, Pt][] = [];
  const joints: [Pt, Pt][] = [];
  for (let k = 1; k * COURSE_H < WALL_BASE - WALL_TOP; k++) {
    const y = WALL_TOP + k * COURSE_H;
    courses.push([[cx - WALL_HW, y], [cx + WALL_HW, y]]);
    const off = (k % 2) * (WALL_HW / 2); // running bond: odd courses step half a tick
    for (let x = cx - WALL_HW + WALL_HW / 2 + off; x < cx + WALL_HW - 2; x += WALL_HW) {
      joints.push([[x, y - COURSE_H], [x, y]]);
    }
  }
  return { rect, courses, joints };
}

/** All four walls into one ink: the outline scaled by the separation, the courses, the
 *  joints (short strokes — an explicit small taper or the engine's default erases them),
 *  and rubble stipple whose tone darkens with the separation. Default group "main". */
export function drawWalls(ink: B.Ink, xs: readonly number[], q: readonly number[]): void {
  const cxs = wallXs(xs);
  for (let i = 0; i < cxs.length; i++) {
    const sep = separation(q, i);
    const c = wallCut(cxs[i]);
    B.outline(ink, c.rect, { w: 1.1 + 2.6 * sep, run: 0 });
    for (const line of c.courses) B.stroke(ink, line, 0.8, { swell: false });
    for (const tick of c.joints) B.stroke(ink, tick, 0.7, { swell: false, taper: 3 });
    // The engine is plain JS: stipple's destructured default `tone = () => 0.5` infers a
    // literal-return type (hatch escapes this by destructuring inside its body), so the
    // computed tone carries the widening assertion. Behaviour unchanged — dots follow sep.
    B.stipple(ink, [c.rect], { density: 0.02, r: 0.6, seed: 29 + i, tone: (() => 0.3 + 0.6 * sep) as () => 0.5, thr: 0.2 });
  }
}
