import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import type { PairAnalysis } from "./model";
import { DIAL, tipOf } from "./draw-sundial";

export const PANEL_H = 2 * DIAL.scale;
export const SHADOW_EPS = 0.03;
export const OXIDE_RED = "#8e3b2e";

function polyPath(poly: readonly (readonly [number, number])[]): Path2D | undefined {
  if (typeof Path2D === "undefined") return undefined;
  const p = new Path2D();
  for (let i = 0; i < poly.length; i++) {
    const [x, y] = poly[i];
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

export function panelRect(shadow: number): [number, number, number, number] | null {
  if (Math.abs(shadow) < SHADOW_EPS) return null;
  const xEnd = DIAL.cx + shadow * DIAL.scale;
  return [Math.min(DIAL.cx, xEnd), DIAL.cy, Math.max(DIAL.cx, xEnd), DIAL.cy + PANEL_H];
}

export function drawShadowPanel(
  ink: B.Ink,
  wash: Wash,
  angleDeg: number,
  len: number,
  pair: PairAnalysis,
): void {
  const [ax, ay] = tipOf(angleDeg, len);
  const xEnd = DIAL.cx + pair.shadow * DIAL.scale;

  // Plumb scratch from a's tip straight to b's hour line
  B.stroke(ink, [[ax, ay], [xEnd, DIAL.cy]], 0.9);

  // Right-angle square nick at the foot of the plumb line
  if (Math.abs(pair.shadow) >= SHADOW_EPS && Math.abs(ay - DIAL.cy) >= 12) {
    const sx = pair.shadow > 0 ? -10 : 10;
    const sy = ay < DIAL.cy ? -10 : 10;
    B.stroke(
      ink,
      [
        [xEnd + sx, DIAL.cy],
        [xEnd + sx, DIAL.cy + sy],
        [xEnd, DIAL.cy + sy],
      ],
      0.8,
    );
  }

  // Shadow segment along b's line
  B.stroke(ink, [[DIAL.cx, DIAL.cy], [xEnd, DIAL.cy]], 2.2);

  const rect = panelRect(pair.shadow);
  if (!rect) return;
  const [x0, y0, x1, y1] = rect;
  const poly: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const path = polyPath(poly);

  if (pair.dot >= 0) {
    wash.add({
      path,
      polys: [poly],
      color: PIGMENT.blueGrey,
      alpha: 0.28,
      t0: 0,
      dur: 0.01,
    });
    B.outline(ink, poly, { w: 1.2 });
  } else {
    wash.add({
      path,
      polys: [poly],
      color: OXIDE_RED,
      alpha: 0.34,
      t0: 0,
      dur: 0.01,
    });
    B.outline(ink, poly, { w: 1.2 });
    B.hatch(ink, [poly], { angle: Math.PI / 4, spacing: 9, tone: () => 0.7, wMax: 1.0, seed: 1 });
    B.hatch(ink, [poly], { angle: -Math.PI / 4, spacing: 9, tone: () => 0.7, wMax: 1.0, seed: 2 });
  }
}
