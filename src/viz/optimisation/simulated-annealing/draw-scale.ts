/**
 * draw-scale — the brass acceptance scale and the refused-climb chips tray: the scale's needle
 * equals metropolisAccept(ΔE, T) to the pin, a stained wash wedge spans [0, P] across the upper
 * semicircle, and every refused uphill climb collects as one small iron chip piled neatly in the
 * tray beneath. Pure module — no DOM, no Path2D; the scene owns ink.build() and the frame.
 */
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { metropolisAccept } from "./model";

export interface ScaleDrawResult {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly prob: number;
  readonly needleAngle: number; // [-π, 0] across upper semicircle: -π = 0, 0 = 1
  readonly chipCount: number;
}

/** Maps probability p in [0, 1] to upper semicircle angle in [-π, 0]. */
export function scaleNeedleAngle(prob: number): number {
  const p = Math.min(1, Math.max(0, prob));
  return -Math.PI + p * Math.PI;
}

/** Chips visible in the tray are capped at 64 (chipCount stays exact). */
const CHIP_VISUAL_CAP = 64;

/** Builds B.Ink + stained acceptance-arc Wash for the brass scale and chips tray.
 *  When deltaE and temp are provided, prob = metropolisAccept(deltaE, temp); at strike 0, prob = 0. */
export function buildAcceptanceScale(
  scale: readonly [number, number, number],          // [1000, 260, 120]
  tray: readonly [number, number, number, number],   // [910, 360, 1090, 412]
  deltaE: number | null,
  temp: number,
  refusedCount: number,
): ScaleDrawResult {
  const prob = deltaE === null ? 0 : metropolisAccept(deltaE, temp);
  const needleAngle = scaleNeedleAngle(prob);
  const [cx, cy, r] = scale;

  const ink = new B.Ink();
  const wash = new Wash();

  // The brass face: the upper semicircle rim from P = 0 (left) to P = 1 (right), its ten ticks,
  // and a low cabinet frame under it sitting clear of the tray.
  const rim: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = -Math.PI + (i / 48) * Math.PI;
    rim.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  B.outline(ink, rim, { w: 2.0 });
  for (let t = 0; t <= 10; t++) {
    const a = -Math.PI + (t / 10) * Math.PI;
    B.stroke(ink, [[cx + (r - 6) * Math.cos(a), cy + (r - 6) * Math.sin(a)], [cx + (r + 4) * Math.cos(a), cy + (r + 4) * Math.sin(a)]], t % 5 === 0 ? 1.6 : 1.0);
  }
  const cabinet: [number, number][] = [[cx - r, cy], [cx + r, cy], [cx + r - 12, cy + 64], [cx - r + 12, cy + 64]];
  B.hatch(ink, [cabinet], { angle: -0.5, spacing: 8, tone: () => 0.3, wMax: 1.1, seed: 4 });
  B.outline(ink, cabinet, { w: 1.6 });

  // The needle at the exact probability angle and its hub.
  B.stroke(ink, [[cx, cy], [cx + (r - 18) * Math.cos(needleAngle), cy + (r - 18) * Math.sin(needleAngle)]], 2.4);
  ink.dot(cx, cy, 3.6);

  // The stained acceptance wedge from P = 0 to the needle — the lesson's own pigment.
  if (prob > 0) {
    const pts: [number, number][] = [[cx, cy]];
    const steps = Math.max(2, Math.ceil(prob * 48));
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI + (i / steps) * (needleAngle + Math.PI);
      pts.push([cx + (r - 6) * Math.cos(a), cy + (r - 6) * Math.sin(a)]);
    }
    wash.add({ polys: [pts], color: PIGMENT.optimisation, alpha: 0.25, origin: [cx, cy], t0: 0, dur: 1.0, spill: 3, seed: 7 });
  }

  // The chips tray: its frame below the scale, refused climbs piled neatly inside it.
  const [tx0, ty0, tx1, ty1] = tray;
  B.outline(ink, [[tx0, ty0], [tx1, ty0], [tx1, ty1], [tx0, ty1]], { w: 1.6 });
  const chipW = 10, chipH = 6, gapX = 2, gapY = 2;
  const perRow = Math.max(1, Math.floor((tx1 - tx0 - 8 + gapX) / (chipW + gapX)));
  const visible = Math.min(refusedCount, CHIP_VISUAL_CAP);
  for (let i = 0; i < visible; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    // Neat rows stack from the tray's floor upward.
    const x = tx0 + 4 + col * (chipW + gapX);
    const y = ty1 - 4 - chipH - row * (chipH + gapY);
    const chip: [number, number][] = [[x, y], [x + chipW, y], [x + chipW, y + chipH], [x, y + chipH]];
    B.hatch(ink, [chip], { angle: 0.45, spacing: 3, tone: () => 0.7, wMax: 1.2, seed: 11 });
    B.stroke(ink, [...chip, chip[0]], 0.9);
  }

  return { ink, wash, prob, needleAngle, chipCount: refusedCount };
}