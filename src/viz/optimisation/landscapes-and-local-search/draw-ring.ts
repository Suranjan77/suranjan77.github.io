import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { BUDGET, GLOBAL_MIN, GLOBAL_RING_RADIUS, type RingHit } from "./model";
import { toSurveyX, toSurveyY } from "./draw-survey";

export const RING_CENTER: readonly [number, number] = [
  toSurveyX(GLOBAL_MIN[0]),
  toSurveyY(GLOBAL_MIN[1]),
];
export const RING_RX = (GLOBAL_RING_RADIUS / 5.0) * 1220;
export const RING_RY = (GLOBAL_RING_RADIUS / 4.2) * 780;
export const RING_DASHES = 24;

export function isRingStained(
  hit: RingHit | null,
  progress: number,
  budget = BUDGET,
): boolean {
  const clampedP = Math.max(0, Math.min(1, progress));
  return hit !== null && Math.round(clampedP * budget) >= hit.measure;
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

function drawDashedEllipse(
  ink: B.Ink,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  dashes: number,
  w: number,
): void {
  const step = (Math.PI * 2) / dashes;
  for (let i = 0; i < dashes; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.56;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 4; k++) {
      const a = a0 + (a1 - a0) * (k / 4);
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    B.stroke(ink, pts, w, { taper: 2, swell: false });
  }
}

export function drawGlobalRing(
  ink: B.Ink,
  wash: Wash,
  hit: RingHit | null,
  progress: number,
): boolean {
  const [cx, cy] = RING_CENTER;
  drawDashedEllipse(ink, cx, cy, RING_RX, RING_RY, RING_DASHES, 1.35);

  const stained = isRingStained(hit, progress, BUDGET);
  if (stained) {
    const poly = B.ellipsePts(cx, cy, RING_RX, RING_RY, 0, 48);
    wash.add({
      path: makePath2D(poly),
      polys: [poly],
      color: PIGMENT.optimisation,
      alpha: 0.24,
      t0: 0,
      dur: 0.01,
      seed: 19,
    });
    drawDashedEllipse(ink, cx, cy, RING_RX - 8, RING_RY - 8, 16, 1.1);
  }
  return stained;
}
