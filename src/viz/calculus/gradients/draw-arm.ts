// draw-arm.ts — the sighting arm: a rule the reader swings round the pin, with the signed climb
// along it engraved at the tip. Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no
// clock. The scene recuts this on every arm swing and every pin move (the pin carries the arm's
// centre) and engraves the tip's figure on canvas every frame from a fresh cut.

import { B } from "@/viz/plate/engine/index.js";
import { climb, type Pt } from "./model";
import { toSheet } from "./sheet";

/** The rule reaches RULE_R px — the dial's own interaction radius (dial.js position()), so the
 *  drawn arm and the ring the hand grabs are the same length. */
const RULE_R = 90;
/** The tip's figure stands LABEL_R px from the pin along the arm. Proof of the box clearance:
 *  every letter point is then at least 130 − hypot(24.05, 13) = 102.6 px from the pin, and every
 *  box point is at most hypot(56, 84) = 100.96 px — radially disjoint; the sweep measured the
 *  worst legal gap at 3.51 px (and rejected HW = 60, whose gap is 1.24 px). */
const LABEL_R = 130;
/** Engravings keep MARGIN px inside the map rect. The map has no drawn frame — the margin guards
 *  the region, not ink: a figure may not hang off the hill country's sheet. */
const MARGIN = 2;
/** A rule clipped shorter than MIN_RULE px is skipped — a stub reads as a speck, not a line. */
const MIN_RULE = 2;
/** The label's box at size 16: half-width TW from the widest reachable figure "+11.98" (48.1 px
 *  of raw advance — every reachable label is ≤ 6 characters, and |climb| ≤ |∇f| < 12), with
 *  TTOP/TBOT measured from the baseline. Track is 0: engraveText adds track·size per character
 *  (plate.js:93), and 0.06 would push the half-width past TW and break the clearance proof. */
const TW = 24.05, TTOP = 13, TBOT = 2;

type Rect = readonly [number, number, number, number];

export interface ArmCut {
  /** The rule from the pin along the arm, clipped to rect — or null where the clip leaves less
   *  than MIN_RULE px (a boundary pin pointing off the map). Endpoints on the boundary are kept:
   *  a rule lying exactly along a map edge is still a rule. */
  rule: [[number, number], [number, number]] | null;
  /** The tip's signed climb and where its baseline stands — or null where neither side of the pin
   *  has room for the whole figure inside rect with MARGIN to spare. The spoken figure rides
   *  C4's arm voice either way; only the engraving is skipped. No slide fallback exists: the
   *  sweep proved sliding the label elsewhere breaks the box clearance. */
  label: { text: string; x: number; y: number } | null;
}

/** One arm's geometry: the same climb formula C4's arm voice and C7's ledgerCut use — a =
 *  degrees·π/180, math direction [cos a, −sin a] — so the engraved figure, the spoken figure and
 *  the rule can never disagree. On the sheet the direction is [cos a, sin a]: y runs down, so
 *  theta grows clockwise from east, exactly as the dial turns. The quarter-turns stay exact: at
 *  90°, cos π/2 ≈ 6.1e-17, and 3·that rounds below half an ULP of 3 — the figures read +3.00,
 *  not +2.99 (C7's test precedent). */
export function armCut(rect: Rect, p: Pt, thetaDeg: number): ArmCut {
  const [px, py] = toSheet(p);
  const a = (thetaDeg * Math.PI) / 180;
  const sx = Math.cos(a), sy = Math.sin(a); // the sheet direction
  const up = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]);
  // The signed figure: "+" only when positive — toFixed's ASCII minus is the house convention
  // (C5's "-4" benchmark). Track-free at size 16, w500, on canvas.
  const text = `${up >= 0 ? "+" : ""}${up.toFixed(2)}`;
  // The rule: RULE_R px along (sx, sy), clipped to rect. The pin's bounds are the map's own sheet
  // rect, so only the exit end can leave — one slab test per axis; a negative t means the arm
  // points off the map from a boundary pin and there is nothing to draw.
  const dx = RULE_R * sx, dy = RULE_R * sy;
  let t = 1;
  if (dx > 0) t = Math.min(t, (rect[2] - px) / dx);
  else if (dx < 0) t = Math.min(t, (rect[0] - px) / dx);
  if (dy > 0) t = Math.min(t, (rect[3] - py) / dy);
  else if (dy < 0) t = Math.min(t, (rect[1] - py) / dy);
  const rule: ArmCut["rule"] = RULE_R * t >= MIN_RULE ? [[px, py], [px + dx * t, py + dy * t]] : null;
  // The tip's figure: the tip side first, then the fall side. Legal means the whole box —
  // anchor ± (TW, −TTOP/+TBOT) — sits inside rect with MARGIN to spare. Neither legal → no
  // engraving; C4's arm voice and C7's chalk ledger already carry the figure.
  const fits = (x: number, y: number) =>
    x - TW >= rect[0] + MARGIN && x + TW <= rect[2] - MARGIN &&
    y - TTOP >= rect[1] + MARGIN && y + TBOT <= rect[3] - MARGIN;
  let label: ArmCut["label"] = null;
  const tx = px + LABEL_R * sx, ty = py + LABEL_R * sy;
  if (fits(tx, ty)) label = { text, x: tx, y: ty };
  else if (fits(px - LABEL_R * sx, py - LABEL_R * sy)) label = { text, x: px - LABEL_R * sx, y: py - LABEL_R * sy };
  return { rule, label };
}

/** The arm into one ink — the rule alone, at 1.2 with swell:false: C7's staff weight (0.9) is the
 *  construction-line precedent, raised because the arm is the interactive drawing. The tip's
 *  figure is engraved on canvas every frame from a fresh cut, never part of this ink — and the
 *  instrument draws after the arm (Scene's draw order), so its box overdraws any rule graze at
 *  the pin, Ink being stroke-only. */
export function drawArm(ink: B.Ink, cut: ArmCut): void {
  if (cut.rule) B.stroke(ink, cut.rule, 1.2, { swell: false });
}
