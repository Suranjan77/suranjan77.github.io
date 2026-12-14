import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { DEG } from "./model";

export const DIAL = {
  cx: 530,
  cy: 455,
  r: 270,
  scale: 118,
  cosAt: [530, 951] as const,
};

export function tipOf(angleDeg: number, len: number): [number, number] {
  const rad = angleDeg * DEG;
  return [DIAL.cx + len * DIAL.scale * Math.cos(rad), DIAL.cy - len * DIAL.scale * Math.sin(rad)];
}

function circlePts(cx: number, cy: number, r: number, steps = 72): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function starPts(cx: number, cy: number, outerR: number, innerR: number, points = 8): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

export function drawDialFace(ink: B.Ink): void {
  // Outer double ring
  B.outline(ink, circlePts(DIAL.cx, DIAL.cy, DIAL.r, 96), { w: 1.8 });
  B.outline(ink, circlePts(DIAL.cx, DIAL.cy, DIAL.r - 12, 96), { w: 0.9 });

  // 24 hour tick lines every 15°, longer at cardinal angles
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = deg * DEG;
    const cardinal = deg % 90 === 0;
    const rOuter = DIAL.r - 12;
    const rInner = cardinal ? DIAL.r - 36 : DIAL.r - 24;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    B.stroke(
      ink,
      [
        [DIAL.cx + rInner * c, DIAL.cy - rInner * s],
        [DIAL.cx + rOuter * c, DIAL.cy - rOuter * s],
      ],
      cardinal ? 1.4 : 0.8,
    );
  }

  // Eight-point compass star at the pivot
  B.outline(ink, starPts(DIAL.cx, DIAL.cy, 18, 7, 8), { w: 1.0 });

  // Fixed east-west rod b = (2, 0) from pivot to (905, 560) with arrowhead
  const [bx, by] = tipOf(0, 2);
  B.stroke(ink, [[DIAL.cx, DIAL.cy], [bx, by]], 2.2);
  B.stroke(ink, [[bx - 13, by - 6], [bx, by]], 1.6);
  B.stroke(ink, [[bx - 13, by + 6], [bx, by]], 1.6);
}

export function drawRodA(ink: B.Ink, angleDeg: number, len: number, dragging: boolean): void {
  const [ax, ay] = tipOf(angleDeg, len);
  B.stroke(ink, [[DIAL.cx, DIAL.cy], [ax, ay]], 2.6);
  B.outline(ink, circlePts(ax, ay, dragging ? 13 : 10, 32), { w: dragging ? 2.0 : 1.5 });
  ink.dot(DIAL.cx, DIAL.cy, 3.5);
}

export function drawDialLabels(
  ctx: CanvasRenderingContext2D,
  angleDeg: number,
  len: number,
  cosVal: number,
): void {
  const [bx, by] = tipOf(0, 2);
  engraveText(ctx, "b", bx + 62, by - 6, { font: FONTS.roman, size: 28, italic: true, weight: 600, align: "left" });

  const [ax, ay] = tipOf(angleDeg, len);
  const dx = ax - DIAL.cx;
  const dy = ay - DIAL.cy;
  const dist = Math.hypot(dx, dy) || 1;
  const lx = ax + (dx / dist) * 37;
  const ly = ay + (dy / dist) * 37 + 6;
  engraveText(ctx, "a", lx, ly, { font: FONTS.roman, size: 28, italic: true, weight: 600, align: "center" });

  const cosText = Number.isFinite(cosVal) ? `cos θ = ${cosVal.toFixed(2)}` : "cos θ = —";
  engraveText(ctx, cosText, DIAL.cosAt[0], DIAL.cosAt[1], {
    font: FONTS.roman,
    size: 28,
    italic: true,
    weight: 500,
    align: "center",
  });
}
