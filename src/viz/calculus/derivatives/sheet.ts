/**
 * World layout (1920 × 1080) and coordinate transforms for "The road over the pass".
 *
 * One source of truth shared by Scene.tsx and every draw-* module.
 */
import { X_MAX, X_MIN } from "./model";

export type Rect = readonly [number, number, number, number];
export type Pt2 = [number, number];

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as Rect,
  head: [120, 92] as readonly [number, number],
  survey: [120, 142, 1410, 625] as Rect,
  legend: [1445, 142, 365, 225] as Rect,
  level: [1445, 385, 1810, 685] as Rect,
  rack: [230, 650, 1185, 680] as Rect,
  tap: [1255, 665] as readonly [number, number],
  tapRadius: 24,
  book: [120, 715, 1410, 975] as Rect,
  sheetSwitch: [1445, 715, 1810, 975] as Rect,
} as const;

/** Survey-sheet plot mapping: chainage 900 (x = 0) sits at wx = 765; y = 0 sits at wy = 425. */
export const SURVEY_PLOT = {
  cx: 765,
  cy: 425,
  xScale: 235,
  yScale: 84,
  datumY: 598,
} as const;

export function xToSheet(x: number): number {
  return SURVEY_PLOT.cx + x * SURVEY_PLOT.xScale;
}

export function sheetToX(wx: number): number {
  return (wx - SURVEY_PLOT.cx) / SURVEY_PLOT.xScale;
}

export function yToSheet(y: number): number {
  return SURVEY_PLOT.cy - y * SURVEY_PLOT.yScale;
}

export function sheetToY(wy: number): number {
  return (SURVEY_PLOT.cy - wy) / SURVEY_PLOT.yScale;
}

export function toSheet(x: number, y: number): Pt2 {
  return [xToSheet(x), yToSheet(y)];
}

export function clampX(x: number): number {
  return Math.max(X_MIN + 0.05, Math.min(X_MAX - 0.05, x));
}

/**
 * Liang–Barsky line-segment clip against an axis-aligned rectangle [x0, y0, x1, y1].
 * Returns the clipped segment or null if completely outside.
 */
export function clipLineToRect(p0: Pt2, p1: Pt2, rect: Rect): [Pt2, Pt2] | null {
  const [x0, y0, x1, y1] = rect;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, p0[0] - x0],
    [dx, x1 - p0[0]],
    [-dy, p0[1] - y0],
    [dy, y1 - p0[1]],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return [
    [p0[0] + t0 * dx, p0[1] + t0 * dy],
    [p0[0] + t1 * dx, p0[1] + t1 * dy],
  ];
}
