// draw-book.ts — lower-centre open level book tracing the profile of slopes f′(x).
// Pure: maths in, strokes into B.Ink; no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import { CORNER_X, X_MAX, X_MIN, isAtCorner, trueGrade, xOfChainage, type RoadProfile } from "./model";
import type { Pt2, Rect } from "./sheet";

export const BOOK_Y_MAX = 2.6;
export const BOOK_TICKS = [300, 600, 900, 1200, 1500] as const;

export interface BookSample {
  readonly x: number;
  readonly grade: number;
}

export interface BookCut {
  readonly rect: Rect;
  readonly plot: Rect;
  readonly zeroY: number;
  readonly segments: readonly Pt2[][];
  readonly openCircles: readonly Pt2[];
  readonly currentX: number;
  readonly currentDot: Pt2 | null;
  readonly marginalNote: { readonly text: string; readonly at: Pt2 } | null;
  readonly readoutText: string;
}

export function bookX(x: number, plot: Rect): number {
  return plot[0] + ((x - X_MIN) / (X_MAX - X_MIN)) * (plot[2] - plot[0]);
}

export function bookY(grade: number, plot: Rect): number {
  const cy = (plot[1] + plot[3]) / 2;
  const halfH = (plot[3] - plot[1]) / 2 - 12;
  const clamped = Math.max(-BOOK_Y_MAX, Math.min(BOOK_Y_MAX, grade));
  return cy - (clamped / BOOK_Y_MAX) * halfH;
}

/**
 * Group sorted (x, grade) samples into contiguous polylines, splitting across gaps
 * larger than `maxGap` or across a road corner (e.g. chainage 900 on the broken road).
 */
export function buildBookSegments(
  profile: RoadProfile,
  samples: readonly BookSample[],
  plot: Rect,
  maxGap = 0.22,
): Pt2[][] {
  if (samples.length === 0) return [];
  const sorted = [...samples].sort((a, b) => a.x - b.x);
  const segs: Pt2[][] = [];
  let cur: Pt2[] = [];
  let prevX: number | null = null;

  for (const s of sorted) {
    if (isAtCorner(profile, s.x, 0.02)) {
      if (cur.length >= 2) segs.push(cur);
      cur = [];
      prevX = null;
      continue;
    }
    const crossedCorner =
      profile.corner !== undefined &&
      prevX !== null &&
      ((prevX < profile.corner && s.x > profile.corner) ||
        (prevX > profile.corner && s.x < profile.corner));
    if (prevX !== null && (s.x - prevX > maxGap || crossedCorner)) {
      if (cur.length >= 2) segs.push(cur);
      cur = [];
    }
    cur.push([bookX(s.x, plot), bookY(s.grade, plot)]);
    prevX = s.x;
  }
  if (cur.length >= 2) segs.push(cur);
  return segs;
}

export function bookCut(
  profile: RoadProfile,
  x: number,
  samples: readonly BookSample[],
  rect: Rect,
): BookCut {
  const [x0, y0, x1, y1] = rect;
  const plot: Rect = [x0 + 36, y0 + 28, x1 - 36, y1 - 24];
  const zeroY = bookY(0, plot);
  const segments = buildBookSegments(profile, samples, plot);

  const openCircles: Pt2[] = [];
  if (profile.corner !== undefined) {
    const cx = bookX(CORNER_X, plot);
    openCircles.push([cx, bookY(0, plot)], [cx, bookY(1, plot)]);
  }

  const g = trueGrade(profile, x);
  const currentX = bookX(x, plot);
  const currentDot: Pt2 | null = g !== null ? [currentX, bookY(g, plot)] : null;

  const marginalNote =
    profile.corner !== undefined
      ? { text: "at 900: left blank (0 in practice)", at: [x1 - 44, y1 - 10] as Pt2 }
      : null;

  const readoutText =
    g === null ? "grade at 900: blank (0 left, 1 right)" : `grade ${g >= 0 ? "+" : ""}${g.toFixed(2)}`;

  return {
    rect,
    plot,
    zeroY,
    segments,
    openCircles,
    currentX,
    currentDot,
    marginalNote,
    readoutText,
  };
}

export function drawBook(ink: B.Ink, cut: BookCut): void {
  const [x0, y0, x1, y1] = cut.rect;
  const [px0, py0, px1, py1] = cut.plot;
  const midX = (x0 + x1) / 2;

  // Outer book cover and inner open-page rule.
  const cover: Pt2[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const pages: Pt2[] = [
    [x0 + 6, y0 + 5],
    [x1 - 6, y0 + 5],
    [x1 - 6, y1 - 5],
    [x0 + 6, y1 - 5],
  ];
  B.outline(ink, cover, { closed: true, w: 1.6, run: 0 });
  B.outline(ink, pages, { closed: true, w: 0.85, run: 0 });

  // Centre spine crease.
  ink.add([[midX, y0 + 5], [midX, y1 - 5]], 0.9);

  // Faint horizontal ledger rulings at +1 and -1, plus bold zero line.
  const yPlus1 = bookY(1, cut.plot);
  const yMinus1 = bookY(-1, cut.plot);
  ink.add([[px0, yPlus1], [px1, yPlus1]], 0.45);
  ink.add([[px0, yMinus1], [px1, yMinus1]], 0.45);
  B.stroke(ink, [[px0, cut.zeroY], [px1, cut.zeroY]], 1.15, { swell: false });

  // Chainage ticks along the bottom rule matching the survey sheet.
  for (const ch of BOOK_TICKS) {
    const tx = bookX(xOfChainage(ch), cut.plot);
    ink.add([[tx, py1 - 4], [tx, py1 + 4]], 0.85);
  }

  // Current position hairline.
  ink.add([[cut.currentX, py0], [cut.currentX, py1]], 0.6);

  // Traced pencil curve(s) of slopes.
  for (const seg of cut.segments) {
    B.stroke(ink, seg, 1.9);
  }

  // Open circles at the broken-road discontinuity (chainage 900 left blank).
  for (const [cx, cy] of cut.openCircles) {
    const ring: Pt2[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2) / 20;
      ring.push([cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5]);
    }
    B.outline(ink, ring, { closed: true, w: 1.25, run: 0 });
  }

  // Current pencil dot.
  if (cut.currentDot) {
    ink.dot(cut.currentDot[0], cut.currentDot[1], 3.4);
  }
}
