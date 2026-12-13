// draw-bellows.ts — the pump's picture: two boards with a pleated body between them, standing on
// a foot, with a plunger knob the reader presses. Pure: strokes into a B.Ink, no canvas, no DOM,
// no clock. The hold's value squeezes; this module owns the geometry and the squeeze mapping only
// — the press count and its gradient step are P83's watchBellows, untouched.

import { B } from "@/viz/plate/engine/index.js";

/** The pump's pins — centred on the hold's wiring (P83's LAYOUT.bellows [1230, 640, 55]); every
 *  drawn point stays inside the r 55 press circle. Worst case at rest: the foot's corners, 53.85 px
 *  from centre (printer); pressed states pull knob and board toward the centre, so rest is the
 *  extreme for every part. */
export const PUMP = {
  cx: 1230,          // the hold's centre — x
  cy: 640,           // the hold's centre — y
  r: 55,             // the press circle — the control's hit area; the picture never leaves it
  footTop: 678,      // where the foot meets the base board (baseBot)
  footBot: 690,      // the floor line the foot stands on
  footHalf: 20,      // the foot's half-width at its bottom; its top narrows by 4 px each side
  baseTop: 670,      // the base board's top — the pleats' lower anchors
  baseBot: 678,      // the base board's underside
  boardHalf: 34,     // both boards' half-width
  restY: 610,        // the moving board's underside at rest — the chamber stands open 60 px
  pressedY: 648,     // ... fully pressed — closed to 22 px; the pleats stay visible, boards never touch
  moveT: 6,          // the boards' thickness
  pleatHalf: 20,     // the pleats' swing, each side of centre
  pleats: 8,         // pleat segments — nine points, one stroke
  knobL: 9,          // the plunger stem's length above the moving board's top
  knobDotDy: 11,     // the knob ball's centre above the board's top
  knobDotR: 2.5,
};

/** The squeeze: the moving board's underside walks restY → pressedY with the hold's value. One
 *  second of hold (rate 1) closes the chamber 60 → 22 px; the quarter-second spring-back (decay 4)
 *  opens it again. The hold guarantees v ∈ [0, 1] — no clamp here. */
export const boardUnderY = (v: number): number => PUMP.restY + v * (PUMP.pressedY - PUMP.restY);

/** Cut the pump at squeeze v — six ink entries whatever v: base board, foot, pleats, moving board,
 *  plunger stem, knob ball. No hatch, no stipple, no RNG: line work like the balance (P87), its
 *  tone from the hold's own motion. Rebuilds are deterministic by construction; widths 0.9–1.6 with
 *  taper 3 survive minW as P87/P88's strokes do. */
export function drawBellows(ink: B.Ink, v: number): void {
  const { cx, footTop, footBot, footHalf, baseTop, baseBot, boardHalf, moveT, pleatHalf, pleats, knobL, knobDotDy, knobDotR } = PUMP;
  const u = boardUnderY(v); // the moving board's underside
  const top = u - moveT;    // ... its top face

  B.outline(ink, [[cx - boardHalf, baseTop], [cx + boardHalf, baseTop],
                  [cx + boardHalf, baseBot], [cx - boardHalf, baseBot]], { w: 1.4 }); // the base board
  B.outline(ink, [[cx - footHalf + 4, footTop], [cx + footHalf - 4, footTop],
                  [cx + footHalf, footBot], [cx - footHalf, footBot]], { w: 1.4 });   // the foot

  const pts: [number, number][] = []; // the pleats — one zigzag stroke, board to base
  for (let k = 0; k <= pleats; k++) {
    pts.push([cx + (k % 2 === 0 ? -pleatHalf : pleatHalf), u + ((baseTop - u) * k) / pleats]);
  }
  B.stroke(ink, pts, 0.9, { taper: 3 });

  B.outline(ink, [[cx - boardHalf, top], [cx + boardHalf, top],
                  [cx + boardHalf, u], [cx - boardHalf, u]], { w: 1.4 });            // the moving board
  B.stroke(ink, [[cx, top], [cx, top - knobL]], 1.6, { taper: 3 });                 // the plunger stem
  ink.dot(cx, top - knobDotDy, knobDotR);                                           // the knob ball
}
