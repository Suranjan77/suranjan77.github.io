/**
 * Shared geometric & drawing helpers for light lessons (`FieldForm` + `OpticsDraw`).
 * Pure: no three.js, no DOM.
 */
import type { Vec3 } from "../camera";
import type { Linear } from "../types";
import type { OpticsDraw } from "./types";

export interface StageView {
  cx: number;
  cy: number;
  unit: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export function viewFor(
  left: number,
  top: number,
  width: number,
  height: number,
  reachX = 2.4,
  reachY = 2.1,
  cyRatio = 0.5,
): StageView {
  const unit = Math.max(10, Math.min(width / (2 * reachX), height / (2 * reachY)));
  return { cx: left + width / 2, cy: top + height * cyRatio, unit, left, top, width, height };
}

export const toFrame = (v: StageView, x: number, y: number, z = 0): Vec3 => [
  v.cx + x * v.unit,
  v.cy - y * v.unit,
  z * v.unit,
];

export const fromFrame = (v: StageView, q: Vec3): [number, number, number] => [
  (q[0] - v.cx) / v.unit,
  (v.cy - q[1]) / v.unit,
  q[2] / v.unit,
];

export const pointerToStage = (v: StageView, clientX: number, clientY: number): [number, number] => [
  (clientX - v.cx) / v.unit,
  (v.cy - clientY) / v.unit,
];

export function drawCurve2D(
  draw: OpticsDraw,
  v: StageView,
  pts: readonly (readonly [number, number])[],
  colour: Linear,
  alpha: number,
  width = 1.8,
  closed = false,
  dashed = false,
  z = 0,
): void {
  const mapped: Vec3[] = pts.map(([x, y]) => toFrame(v, x, y, z));
  drawPolyline(draw, mapped, width, colour, alpha, closed, dashed);
}

export function drawPolyline(
  draw: OpticsDraw,
  pts: readonly Vec3[],
  width: number,
  colour: Linear,
  alpha: number,
  closed = false,
  dashed = false,
): void {
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    draw.line(pts[i], pts[(i + 1) % pts.length], width, colour, alpha, dashed);
  }
}

export function drawCircle(
  draw: OpticsDraw,
  v: StageView,
  cx: number,
  cy: number,
  r: number,
  colour: Linear,
  alpha: number,
  width = 1.3,
  segments = 32,
  z = 0,
  dashed = false,
): void {
  const pts: Vec3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(toFrame(v, cx + Math.cos(a) * r, cy + Math.sin(a) * r, z));
  }
  drawPolyline(draw, pts, width, colour, alpha, true, dashed);
}

export function drawCross(
  draw: OpticsDraw,
  v: StageView,
  cx: number,
  cy: number,
  size: number,
  colour: Linear,
  alpha: number,
  z = 0,
): void {
  draw.line(toFrame(v, cx - size, cy, z), toFrame(v, cx + size, cy, z), 1.1, colour, alpha);
  draw.line(toFrame(v, cx, cy - size, z), toFrame(v, cx, cy + size, z), 1.1, colour, alpha);
}

export function drawArrow(
  draw: OpticsDraw,
  v: StageView,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  colour: Linear,
  intensity: number,
  width = 3.2,
  z = 0,
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  draw.ribbon(toFrame(v, ax, ay, z), toFrame(v, bx, by, z), width, width, colour, intensity);
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(0.16, len * 0.28);
  const px = -uy * head * 0.55;
  const py = ux * head * 0.55;
  const tip = toFrame(v, bx, by, z);
  draw.line(tip, toFrame(v, bx - ux * head + px, by - uy * head + py, z), 1.6, colour, Math.min(1, intensity * 1.4));
  draw.line(tip, toFrame(v, bx - ux * head - px, by - uy * head - py, z), 1.6, colour, Math.min(1, intensity * 1.4));
}

export function drawRectFrame(
  draw: OpticsDraw,
  v: StageView,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: Linear,
  rimAlpha: number,
  fillAlpha = 0.025,
  z = 0,
): void {
  const p0 = toFrame(v, x0, y0, z);
  const p1 = toFrame(v, x1, y0, z);
  const p2 = toFrame(v, x1, y1, z);
  const p3 = toFrame(v, x0, y1, z);
  if (fillAlpha > 0) draw.quad(p0, p1, p2, p3, colour, fillAlpha, false);
  drawPolyline(draw, [p0, p1, p2, p3], 1.1, colour, rimAlpha, true);
}
