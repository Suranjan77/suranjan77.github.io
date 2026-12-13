// draw-strips.ts — the slice strips: the ground cut along each axis through the pin.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene recuts this
// on every pin move — the strips are the pin's own cross-sections — and engraves the two
// partials at their right ends on canvas every frame.

import { B } from "@/viz/plate/engine/index.js";
import { WINDOW, f, type Pt } from "./model";

/** Heights map at this many sheet pixels per math unit — fixed, never fitted: a shallow cut
 *  lies near-flat. Along any slice through the window |f| ≤ 6.048, so a profile stays
 *  within ±42.34 px of the datum inside the strip's 105-unit band at every pin position. */
export const H_SCALE = 7;
/** The profile spans x0 + 18 to x1 − 96 — 416 units wide; the right 96 hold the slope. */
const INSET_L = 18, INSET_R = 96;
/** The cut sampled at this many points — 120 equal steps across the window. */
const SAMPLES = 121;

type Rect = readonly [number, number, number, number];

/** Where a strip's ground sits in sheet pixels: frame corners, datum ends, profile points,
 *  the notch (the pin's own place) and its stem to the datum. All doubles, all exact — the
 *  engine resamples what it is given, so nothing here leans on landing corners precisely. */
export interface StripCut {
  frame: [number, number][];
  datum: [[number, number], [number, number]];
  profile: [number, number][];
  notch: [number, number];
  stem: [[number, number], [number, number]];
}

/** The plot area of a strip rect: left and right edges of the profile, datum height. */
export function stripPlot(rect: Rect): { x0: number; x1: number; cy: number } {
  return { x0: rect[0] + INSET_L, x1: rect[2] - INSET_R, cy: (rect[1] + rect[3]) / 2 };
}

/** One strip's geometry for a pin at p: axis "x" cuts f(x, p.y) — west to east; axis "y"
 *  cuts f(p.x, y) — south to north. The notch rides the pin's own coordinate at the pin's
 *  own height, so both strips' notches share one sheet y for any p. */
export function stripCut(rect: Rect, p: Pt, axis: "x" | "y"): StripCut {
  const { x0, x1, cy } = stripPlot(rect);
  const span = axis === "x" ? WINDOW.x1 - WINDOW.x0 : WINDOW.y1 - WINDOW.y0;
  const lo = axis === "x" ? WINDOW.x0 : WINDOW.y0;
  const profile: [number, number][] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = lo + span * (i / (SAMPLES - 1));
    const h = axis === "x" ? f(t, p.y) : f(p.x, t);
    profile.push([x0 + (x1 - x0) * (i / (SAMPLES - 1)), cy - h * H_SCALE]);
  }
  const u = axis === "x" ? (p.x - WINDOW.x0) / span : (p.y - WINDOW.y0) / span;
  const notch: [number, number] = [x0 + (x1 - x0) * u, cy - f(p.x, p.y) * H_SCALE];
  return {
    frame: [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]],
    datum: [[x0, cy], [x1, cy]],
    profile,
    notch,
    stem: [[notch[0], cy], notch],
  };
}

/** Both strips into one ink — five strokes each (frame, datum, profile, stem, dot), added
 *  in that order, east first, all in the default group "main". The scene passes
 *  LAYOUT.eastStrip and LAYOUT.northStrip, as P9 passed LAYOUT.tally to its plank: one
 *  source of truth, no constant written down twice. */
export function drawStrips(ink: B.Ink, p: Pt, east: Rect, north: Rect): void {
  const cuts: [Rect, "x" | "y"][] = [[east, "x"], [north, "y"]];
  for (const [rect, axis] of cuts) {
    const c = stripCut(rect, p, axis);
    B.outline(ink, c.frame, { closed: true, w: 1.1, run: 0 });
    B.stroke(ink, c.datum, 0.9, { swell: false });
    B.stroke(ink, c.profile, 1.3);
    ink.add(c.stem, 0.8);
    ink.dot(c.notch[0], c.notch[1], 2.2);
  }
}
