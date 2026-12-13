// draw-map.ts — the hill country: chisel marks, contour cuts, carved benchmarks.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene cuts this
// once at mount — the map depends on neither the pin, the arm nor the step, so it never
// changes and never recuts.

import { B } from "@/viz/plate/engine/index.js";
import { WINDOW, grad, type Level, type Pt } from "./model";
import { toSheet } from "./sheet";

/** One mark is this long in math units (~22 px on the sheet); clipping only shortens it. */
const MARK_LEN = 0.09;
/** Ground gentler than this steepness shows open country — no fall line worth marking. */
const SKIP = 0.5;

/** Contours are cut at multiples of this height — the same 0.5 band the checks walk, so
 *  what the reader sees is exactly what the gate counts. */
export const CONTOUR_STEP = 0.5;
/** A fine line, well above the burin's 0.16 lift. */
const CONTOUR_W = 0.7;

/** The two carved heights: the model's own critical points. */
export const SUMMIT: Pt = { x: 1, y: -1 };
export const PIT: Pt = { x: -1, y: 1 };

/** One chisel mark: its seed and clipped end in math coordinates, and its weight. */
export interface Hachure { p: Pt; q: Pt; w: number }

// The seed grid: 45 columns by 30 rows, a tenth of a unit apart across the window.
const COLS = 44, ROWS = 29;

/** How far along d from p a mark of length len stays inside the window. For a seed on the
 *  sheet's edge moving off it, this is 0 — the mark never begins. */
function clipLen(p: Pt, d: Pt, len: number): number {
  let t = len;
  const edge = (from: number, dir: number, lo: number, hi: number) => {
    if (Math.abs(dir) < 1e-12) return; // parallel to this axis: never crosses it
    const u = ((dir > 0 ? hi : lo) - from) / dir; // distance to the edge being approached
    if (u <= 0) t = 0;
    else if (u < t) t = u;
  };
  edge(p.x, d.x, WINDOW.x0, WINDOW.x1);
  edge(p.y, d.y, WINDOW.y0, WINDOW.y1);
  return t;
}

/** Every mark on the map, derived: seeds on the grid, direction −∇f exactly, weight with
 *  |∇f|; open country and marks that would run off the sheet are left unmarked. On this
 *  grid the kept count is 1,283 — 1,350 seeds less 8 open-country (x = ±1.0 against
 *  y = ±0.95, ±1.05) less 59 edge run-offs (the east column and the south row, less their
 *  shared corner); draw-map.test.ts pins both the set and the number. */
export function hachures(): Hachure[] {
  const out: Hachure[] = [];
  for (let i = 0; i <= COLS; i++) {
    const x = WINDOW.x0 + (WINDOW.x1 - WINDOW.x0) * (i / COLS);
    for (let j = 0; j <= ROWS; j++) {
      const y = WINDOW.y0 + (WINDOW.y1 - WINDOW.y0) * (j / ROWS);
      const g = grad(x, y);
      const m = Math.hypot(g[0], g[1]);
      if (m <= SKIP) continue; // open country around the four critical points
      const d = { x: -g[0] / m, y: -g[1] / m }; // the fall line, unit length
      const t = clipLen({ x, y }, d, MARK_LEN);
      if (t < 0.3 * MARK_LEN) continue; // the mark would run off the sheet at its seed
      out.push({ p: { x, y }, q: { x: x + d.x * t, y: y + d.y * t }, w: 0.3 + 1.3 * Math.min(m / 4, 1) });
    }
  }
  return out;
}

/** The marks as chisel cuts: one tapered stroke each, group "hill". The stroke's own taper
 *  and swell give every mark the burin's heavier middle and feathered ends. */
export function drawHachures(ink: B.Ink): void {
  ink.group("hill");
  for (const h of hachures()) {
    const [x0, y0] = toSheet(h.p), [x1, y1] = toSheet(h.q);
    B.stroke(ink, [[x0, y0], [x1, y1]], h.w);
  }
}

/** The contours as fine lines: one stroke per loop, group "contour". swell false keeps the
 *  hairline even along its length; only the first and last 16 units feather. */
export function drawContours(ink: B.Ink, levels: Level[]): void {
  ink.group("contour");
  for (const lv of levels) {
    for (const loop of lv.loops) {
      const pts = loop.map(([x, y]) => toSheet({ x, y }));
      if (pts.length < 2) continue;
      B.stroke(ink, pts, CONTOUR_W, { swell: false });
    }
  }
}

/** The benchmark glyph in sheet pixels: apex 7 above the centre, base corners 6 left and
 *  right at 5 below. Exported so the test pins the shape exactly, before the engine's
 *  resampling walks it at 2 px steps. */
export function benchTriangle(at: Pt): [number, number][] {
  const [cx, cy] = toSheet(at);
  return [[cx, cy - 7], [cx - 6, cy + 5], [cx + 6, cy + 5]];
}

/** The two benchmarks: a carved triangle and its centre dot each, group "bench". run 0
 *  switches the run-pinch off (it would thin the small outline); the dot is the engine's own stub. */
export function drawBenchmarks(ink: B.Ink): void {
  ink.group("bench");
  for (const at of [SUMMIT, PIT]) {
    B.outline(ink, benchTriangle(at), { closed: true, w: 1.4, run: 0 });
    const [cx, cy] = toSheet(at);
    ink.dot(cx, cy, 1.6);
  }
}
