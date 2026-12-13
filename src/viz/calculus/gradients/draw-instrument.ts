// draw-instrument.ts — the brass pin's compass: a box round the pin's head, a rose with four
// cardinal ticks, and a needle pointing along ∇f at capped length whose tail is the fall line.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene recuts this on
// every pin move (the arm never touches it — the needle is ∇f and not the arm) and engraves the
// face's two lines on canvas every frame from a fresh cut, the C7 ledger-letters precedent.

import { B } from "@/viz/plate/engine/index.js";
import { CAP, grad, type Pt } from "./model";
import { toSheet } from "./sheet";

/** The box is 112 px wide because the face's worst lines fit it: "-0.00 E · -0.00 N" measures
 *  100.61 px of raw advance at size 12 and "steepness 11.99" 92.3 — every reachable string is
 *  shorter (coordinates are at most "-2.20"/"2.20" east-north, steepness under 12). The width is
 *  also load-bearing across modules: the arm's tip label stands LABEL_R = 130 px from the pin
 *  (draw-arm.ts), and at HW = 56 every legal label position clears the box by a measured 3.51 px
 *  worst case; at HW = 60 that collapses to 1.24 px and was rejected by the sweep. */
const HW = 56;
/** The box's skirt: BOX_TOP above the pin, BOX_BOTTOM below. The extra 84 px below carries the
 *  face's two baselines at +52 and +74 (size-12 roman, descender ≈ 2 → +76 inside 84). */
const BOX_TOP = 48, BOX_BOTTOM = 84;
/** The rose stands at RING_R with cardinal ticks reaching TICK_REACH — six pixels of tick. */
const RING_R = 32, TICK_REACH = 38;
/** The needle's half-length is min(m, CAP)·13: at the cap it is 52 px long overall, its head at
 *  r 26 — six pixels inside the rose's ring at 32, so the needle never crosses it. */
const NEEDLE_PX_PER_STEEP = 13;
/** Flat ground has no uphill to point at — C8's FLAT (draw-witness.ts), module-private there and
 *  mirrored here with this comment, as C8 mirrored CONTOUR_W from draw-map.ts. */
const FLAT = 1e-9;

export interface InstrumentCut {
  /** The steepness |∇f| at p — what the face's second line reads. */
  m: number;
  /** The pin itself on the sheet — box, rose and needle all stand on it. */
  center: [number, number];
  /** The compass box clockwise from its top-left corner: TL, TR, BR, BL — one closed outline. */
  box: [[number, number], [number, number], [number, number], [number, number]];
  /** Four cardinal ticks, each from the ring outward: E, S, W, N on the sheet (y runs down). */
  ticks: [[number, number], [number, number]][];
  /** The needle tail→head through the pin's centre, or null where m < FLAT — a dot stands there. */
  needle: [[number, number], [number, number]] | null;
  /** The face's two lines and their baselines, size 12, centred on the pin's x: coordinates,
   *  then steepness. Track is 0 — engraveText adds track·size per character (plate.js:93), and
   *  0.06 would push the worst coords line to ≈ 112.1 px, past the box. */
  face: { coords: string; steepness: string; baselineYs: [number, number] };
}

/** One instrument's geometry for a pin at p. All doubles; the box corners and baselines are the
 *  pin's sheet position offset by exact integers. */
export function instrumentCut(p: Pt): InstrumentCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const [px, py] = toSheet(p);
  const ticks: [[number, number], [number, number]][] = [];
  ticks.push([[px + RING_R, py], [px + TICK_REACH, py]]);   // E
  ticks.push([[px, py + RING_R], [px, py + TICK_REACH]]);   // S — y runs down
  ticks.push([[px - RING_R, py], [px - TICK_REACH, py]]);   // W
  ticks.push([[px, py - RING_R], [px, py - TICK_REACH]]);   // N
  let needle: InstrumentCut["needle"] = null;
  if (m >= FLAT) {
    // The screen direction of ∇f: the math direction with y flipped for the sheet.
    const ux = g[0] / m, uy = -g[1] / m;
    const h = Math.min(m, CAP) * NEEDLE_PX_PER_STEEP;
    needle = [[px - h * ux, py - h * uy], [px + h * ux, py + h * uy]];
  }
  return {
    m,
    center: [px, py],
    box: [[px - HW, py - BOX_TOP], [px + HW, py - BOX_TOP], [px + HW, py + BOX_BOTTOM], [px - HW, py + BOX_BOTTOM]],
    ticks,
    needle,
    face: {
      coords: `${p.x.toFixed(2)} E · ${p.y.toFixed(2)} N`,
      steepness: `steepness ${m.toFixed(2)}`,
      baselineYs: [py + 52, py + 74],
    },
  };
}

/** The whole instrument into one ink — seven strokes in the order the eye reads them: the box, the
 *  rose, four cardinal ticks, and the needle (or a dot where the ground is flat). All in the
 *  default group "main". Weights cite the house precedents: the box and rose are closed outlines
 *  with run: 0 so the run-pinch (burin.js:347) leaves no gap where the burin would lift — one
 *  continuous cut each, light-side swell kept as the house character; ticks at 0.8 swell:false
 *  are C7's tick weight verbatim; the needle at 2.0 with default taper is C8's needle line
 *  verbatim; the flat-ground dot at r 3 is C7's pivot dot. */
export function drawInstrument(ink: B.Ink, p: Pt): void {
  const c = instrumentCut(p);
  const [cx, cy] = c.center;
  B.outline(ink, c.box, { closed: true, w: 1.3, run: 0 });
  B.outline(ink, B.ellipsePts(cx, cy, RING_R, RING_R), { closed: true, w: 1.0, run: 0 });
  for (const t of c.ticks) B.stroke(ink, t, 0.8, { swell: false, taper: 2 });
  if (c.needle) B.stroke(ink, c.needle, 2.0);
  else ink.dot(cx, cy, 3);
}
