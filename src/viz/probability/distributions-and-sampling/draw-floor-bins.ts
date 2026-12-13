// draw-floor-bins.ts — floor flagging, 40 bin chases, stippled grain columns, true
// density curve p(x), and Wash shading under p(x). Pure geometry helpers + Ink/Wash builders.
import { B, Wash, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { BIN_COUNT, PILE_N, WINDOW, binWidth, peakDensity, type Distribution } from "./model";

export const FLOOR = {
  x0: 560,
  x1: 1500,
  y: 950,
  chaseDepth: 10,
  binW: 23.5,
  maxPileH: 220,
  perRow: 4,
  dotR: 1.0,
  curveSamples: 80,
  labelY: 985,
} as const;

/** Maps x in WINDOW [-4, 4] to floor world x in [560, 1500]. */
export const xToFloor = (x: number): number =>
  FLOOR.x0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (FLOOR.x1 - FLOOR.x0);

/** Shared density scale ceiling so the full 2,000-grain pile and p(x) share one vertical axis. */
export function scalePeak(d: Distribution, fullCounts: readonly number[]): number {
  let maxFull = 0;
  for (const c of fullCounts) if (c > maxFull) maxFull = c;
  return Math.max(peakDensity(d), maxFull / (binWidth() * PILE_N), 1e-9);
}

/** Vertical height (px) for a density value under fPeak (clamped to maxPileH). */
export const heightForDensity = (density: number, fPeak: number): number =>
  Math.min(FLOOR.maxPileH, (density / fPeak) * FLOOR.maxPileH);

/** Cuts the floor flagging (top line, bottom line, and 41 shallow bin chases = 43 entries). */
export function drawFloor(ink: B.Ink): void {
  const { x0, x1, y, chaseDepth, binW } = FLOOR;
  B.stroke(ink, [[x0, y], [x1, y]], 1.6, { taper: 3 });
  B.stroke(ink, [[x0, y + chaseDepth], [x1, y + chaseDepth]], 1.0, { taper: 3 });
  for (let i = 0; i <= BIN_COUNT; i++) {
    const x = x0 + i * binW;
    B.stroke(ink, [[x, y], [x, y + chaseDepth]], 0.9, { taper: 2 });
  }
}

/** Cuts one stipple dot per grain in each bin column, growing upward from y = 950. */
export function drawPile(ink: B.Ink, counts: readonly number[], fPeak: number): void {
  const bw = binWidth();
  const colOffsets = [-6.75, -2.25, 2.25, 6.75];
  for (let b = 0; b < BIN_COUNT; b++) {
    const c = counts[b] ?? 0;
    if (c <= 0) continue;
    const h = heightForDensity(c / (bw * PILE_N), fPeak);
    const rows = Math.ceil(c / FLOOR.perRow);
    const rowStep = rows > 1 ? Math.max(1.2, (h - 2) / (rows - 1)) : 0;
    const cx = FLOOR.x0 + (b + 0.5) * FLOOR.binW;
    for (let i = 0; i < c; i++) {
      const row = Math.floor(i / FLOOR.perRow);
      const col = i % FLOOR.perRow;
      const py = Math.max(FLOOR.y - FLOOR.maxPileH, FLOOR.y - 2 - row * rowStep);
      ink.dot(cx + colOffsets[col], py, FLOOR.dotR);
    }
  }
}

/** Samples the density curve p(x) in world coordinates across WINDOW. */
export function densityCurvePoints(d: Distribution, fPeak: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= FLOOR.curveSamples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / FLOOR.curveSamples;
    pts.push([xToFloor(x), FLOOR.y - heightForDensity(d.pdf(x), fPeak)]);
  }
  return pts;
}

/** Cuts the true density curve p(x) over the pile (1 stroke entry). */
export function drawDensityCurve(ink: B.Ink, d: Distribution, fPeak: number): void {
  B.stroke(ink, densityCurvePoints(d, fPeak), 2.0, { taper: 4 });
}

/** Builds a Wash shading the area under p(x) in the probability track pigment. */
export function buildDensityWash(d: Distribution, fPeak: number): Wash {
  const curve = densityCurvePoints(d, fPeak);
  const poly: [number, number][] = [...curve, [FLOOR.x1, FLOOR.y], [FLOOR.x0, FLOOR.y]];
  const path = B.toPath([{ pts: poly, closed: true }]);
  const wash = new Wash({ scale: 1.5 });
  wash.add({
    path,
    polys: [poly],
    color: PIGMENT.probability,
    alpha: 0.34,
    t0: 0,
    dur: 0.01,
    seed: 11,
  });
  return wash;
}

/** Engraves the window edge labels −4, 0, and 4 along the floor edge. */
export function labelFloor(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "−4", FLOOR.x0, FLOOR.labelY, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "0", xToFloor(0), FLOOR.labelY, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "4", FLOOR.x1, FLOOR.labelY, { font: FONTS.roman, size: 18 });
}
