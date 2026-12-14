import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { DEG, words } from "./model";

export const ROSE = {
  cx: 555,
  cy: 517,
  r: 261,
  scale: 142,
  unitR: 192,
  queryR: 235,
};

/** Small angular offsets (degrees) so near-collinear mason words never collide around the rim. */
const LABEL_NUDGE_DEG: Record<string, number> = {
  stone: -7,
  mortar: 8,
  course: 7,
  joint: -9,
  arch: 2,
  chord: 16,
  line: -22,
  plumb: -5,
  level: -8,
  square: 12,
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
  _mode: "reach" | "direction",
  leaderWord: string,
): void {
  const labelR = ROSE.r + 32;
  for (const w of words) {
    const baseAngle = Math.atan2(w.vector[1], w.vector[0]);
    const nudge = (LABEL_NUDGE_DEG[w.word] ?? 0) * DEG;
    const a = baseAngle + nudge;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const lx = ROSE.cx + labelR * ca;
    const ly = ROSE.cy - labelR * sa + 4;
    const align: CanvasTextAlign = ca > 0.25 ? "left" : ca < -0.25 ? "right" : "center";
    engraveText(ctx, w.word.toUpperCase(), lx, ly, {
      font: FONTS.roman,
      size: 23,
      track: 0.1,
      weight: w.word === leaderWord ? 700 : 400,
      align,
    });
  }
}
