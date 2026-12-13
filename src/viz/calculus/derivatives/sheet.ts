/**
 * World layout (1920 × 1080) and coordinate transforms for "The road over the pass".
 *
 * One source of truth shared by Scene.tsx and every draw-* module.
 */
import { X_MAX, X_MIN } from "./model";

export type Rect = readonly [number, number, number, number];
export type Pt2 = [number, number];

export const LAYOUT = {
  border: [70, 44, 1850, 1036] as Rect,
  head: [960, 100] as readonly [number, number],
  survey: [140, 130, 1780, 700] as Rect,
  level: [160, 740, 520, 995] as Rect,
  rack: [600, 716, 1335, 746] as Rect,
  tap: [1390, 731] as readonly [number, number],
  tapRadius: 26,
  book: [560, 780, 1420, 980] as Rect,
  sheetSwitch: [1470, 760, 1880, 950] as Rect,
  captionBox: [160, 1004, 1260, 30] as Rect,
} as const;

/** Survey-sheet plot mapping: chainage 900 (x = 0) sits at wx = 960; y = 0 sits at wy = 470. */
export const SURVEY_PLOT = {
  cx: 960,
  cy: 470,
  xScale: 300,
  yScale: 96,
  datumY: 668,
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
