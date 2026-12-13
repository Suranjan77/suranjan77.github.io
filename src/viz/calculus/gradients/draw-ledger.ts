// draw-ledger.ts — the climb ledger: two gauges on one board. A plumb hung from its pivot
// reads steepness by its depth; a signed staff reads the climb along the sighting arm as a
// sliding mark. Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene
// recuts this on every pin move and every arm swing — the mark rides the arm even where
// watchArm's flat-ground gate would skip it — and engraves the letters beside bob, staff and
// rule on canvas every frame.

import { B, borderInk } from "@/viz/plate/engine/index.js";
import { climb, grad, type Pt } from "./model";

/** The staff carries ±12 units of climb at ten pixels each: the steepest |∇f| in the window
 *  is ≈ 11.985 (at the corners), and |climb| ≤ |∇f| for any arm direction, so the mark never
 *  leaves the staff — there is nothing here to clamp. */
const GAUGE_RANGE = 12;
const GAUGE_PX_PER_CLIMB = 10;
/** The plumb hangs PLUMB_BASE px below its pivot even on flat ground — a hanging line stays
 *  visible at the benchmarks where m = 0 — and deepens by PLUMB_PER_STEEP px for each unit of
 *  steepness. At the steepest corner the depth is ≈ 173.8 px: bob centre ≈ 383.8, inside the
 *  board's foot at 640 with room to spare. */
const PLUMB_BASE = 18;
const PLUMB_PER_STEEP = 13;
/** The plumb's pivot and the staff stand off the board's left edge by these amounts, and the
 *  staff's ends sit this far below the top edge — zero stands at their middle. */
const PLUMB_DX = 120, PLUMB_DY = 60;
const STAFF_DX = 340, STAFF_TOP = 90, STAFF_BOTTOM = 330;
/** Each tick reaches this far right of the staff. */
const TICK_LEN = 12;

type Rect = readonly [number, number, number, number];

/** The ledger's geometry for a pin at p and the arm at thetaDeg degrees: where the plumb hangs
 *  from and to, where the staff stands, the seven ticks of its scale, and where the mark rides.
 *  All doubles — the tick ys alone are exact integers by construction (360 − 10·v). */
export interface LedgerCut {
  /** The steepness |∇f| at p — what the plumb's depth reads. */
  m: number;
  /** The signed climb along the arm at thetaDeg — what the mark reads. */
  climb: number;
  pivot: [number, number];
  bob: [number, number];
  staff: [[number, number], [number, number]];
  ticks: { v: number; y: number }[];
  mark: [number, number];
}

/** One ledger's geometry: the same climb formula C4's arm voice uses — a = degrees·π/180,
 *  direction [cos a, −sin a] on a sheet whose y runs down — so the engraved figure, the spoken
 *  figure and the sliding mark can never disagree. */
export function ledgerCut(rect: Rect, p: Pt, thetaDeg: number): LedgerCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const a = (thetaDeg * Math.PI) / 180;
  const up = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]);
  const zeroY = rect[1] + (STAFF_TOP + STAFF_BOTTOM) / 2; // y0 + 210 = 360 — the staff's middle
  const sx = rect[0] + STAFF_DX;
  const ticks: { v: number; y: number }[] = [];
  for (let v = -GAUGE_RANGE; v <= GAUGE_RANGE; v += 4) {
    ticks.push({ v, y: zeroY - v * GAUGE_PX_PER_CLIMB });
  }
  return {
    m,
    climb: up,
    pivot: [rect[0] + PLUMB_DX, rect[1] + PLUMB_DY],
    bob: [rect[0] + PLUMB_DX, rect[1] + PLUMB_DY + PLUMB_BASE + PLUMB_PER_STEEP * m],
    staff: [[sx, rect[1] + STAFF_TOP], [sx, rect[1] + STAFF_BOTTOM]],
    ticks,
    mark: [sx, zeroY - up * GAUGE_PX_PER_CLIMB],
  };
}

/** The whole ledger into one ink — thirteen strokes in the order the eye reads them: the ruled
 *  frame (borderInk's heavy line and hairline), the plumb with its pivot and bob, the staff,
 *  seven ticks from −12 at the foot up to +12 at the head, and the mark between them. All in
 *  the default group "main". */
export function drawLedger(ink: B.Ink, rect: Rect, p: Pt, thetaDeg: number): void {
  const c = ledgerCut(rect, p, thetaDeg);
  borderInk(ink, [rect[0], rect[1], rect[2], rect[3]]);
  B.stroke(ink, [c.pivot, c.bob], 1.0);
  ink.dot(c.pivot[0], c.pivot[1], 3);
  ink.dot(c.bob[0], c.bob[1], 5);
  B.stroke(ink, c.staff, 0.9, { swell: false });
  const sx = c.staff[0][0];
  for (const t of c.ticks) {
    B.stroke(ink, [[sx, t.y], [sx + TICK_LEN, t.y]], 0.8, { swell: false });
  }
  ink.dot(c.mark[0], c.mark[1], 3.5);
}
