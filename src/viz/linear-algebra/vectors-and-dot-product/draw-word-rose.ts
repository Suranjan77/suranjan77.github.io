import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { DEG, words } from "./model";

export const ROSE = {
  cx: 1450,
  cy: 330,
  r: 210,
  scale: 100,
  unitR: 150,
  queryR: 192,
};

function circlePts(cx: number, cy: number, r: number, steps = 64): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

export function wordTip(v: readonly [number, number], mode: "reach" | "direction"): [number, number] {
  if (mode === "reach") {
    return [ROSE.cx + v[0] * ROSE.scale, ROSE.cy - v[1] * ROSE.scale];
  }
  const len = Math.hypot(v[0], v[1]) || 1;
  return [ROSE.cx + (v[0] / len) * ROSE.unitR, ROSE.cy - (v[1] / len) * ROSE.unitR];
}

export function queryTip(queryDeg: number): [number, number] {
  const rad = queryDeg * DEG;
  return [ROSE.cx + ROSE.queryR * Math.cos(rad), ROSE.cy - ROSE.queryR * Math.sin(rad)];
}

export function drawWordRose(
  ink: B.Ink,
  queryDeg: number,
  mode: "reach" | "direction",
  dragging: boolean,
): void {
  // Outer rose ring
  B.outline(ink, circlePts(ROSE.cx, ROSE.cy, ROSE.r, 72), { w: 1.4 });
  // Faint unit rim when comparing by direction
  if (mode === "direction") {
    B.outline(ink, circlePts(ROSE.cx, ROSE.cy, ROSE.unitR, 72), { w: 0.6 });
  }

  // Ten word-rods
  for (const w of words) {
    const [tx, ty] = wordTip(w.vector, mode);
    B.stroke(ink, [[ROSE.cx, ROSE.cy], [tx, ty]], 1.2);
    ink.dot(tx, ty, 2.2);
  }

  // Query rod and handle ring
  const [qx, qy] = queryTip(queryDeg);
  B.stroke(ink, [[ROSE.cx, ROSE.cy], [qx, qy]], 2.6);
  B.outline(ink, circlePts(qx, qy, dragging ? 12 : 9, 32), { w: dragging ? 2.0 : 1.5 });
  ink.dot(ROSE.cx, ROSE.cy, 3.0);
}

export function drawRoseLabels(
  ctx: CanvasRenderingContext2D,
  mode: "reach" | "direction",
  leaderWord: string,
): void {
  for (const w of words) {
    const [tx, ty] = wordTip(w.vector, mode);
    const dx = tx - ROSE.cx;
    const dy = ty - ROSE.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const lx = tx + (dx / dist) * 16;
    const ly = ty + (dy / dist) * 16 + 4;
    engraveText(ctx, w.word.toUpperCase(), lx, ly, {
      font: FONTS.roman,
      size: 13,
      track: 0.12,
      weight: w.word === leaderWord ? 700 : 400,
      align: "center",
    });
  }
}
