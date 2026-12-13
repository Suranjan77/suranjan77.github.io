// draw-ramp-board.ts — carved ramp board F(x) in relief over (560, 330)–(1500, 700)
// plus the last 12 active grain hairline paths. Pure: strokes into a B.Ink, no DOM.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { WINDOW, type Distribution } from "./model";

export const BOARD = {
  x0: 560,
  y0: 330,
  x1: 1500,
  y1: 700,
  lipThickness: 10,
  samples: 80,
  lastPaths: 12,
  dropLen: 20,
} as const;

/** Maps x in WINDOW [-4, 4] to board world x in [560, 1500]. */
export const xToBoard = (x: number): number =>
  BOARD.x0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (BOARD.x1 - BOARD.x0);

/** Maps u in [0, 1] to board world y (0 at 700, 1 at 330). */
export const uToBoard = (u: number): number => BOARD.y1 - u * (BOARD.y1 - BOARD.y0);

/** Cuts the carved F(x) board silhouette, diagonal body hatch, upper relief curve and underside lip. */
export function drawRampBoard(ink: B.Ink, d: Distribution): void {
  const { x0, x1, y1, lipThickness, samples } = BOARD;
  const curve: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / samples;
    curve.push([xToBoard(x), uToBoard(d.cdf(x))]);
  }
  const body: [number, number][] = [...curve, [x1, y1], [x0, y1]];
  B.hatch(ink, [body], { angle: -0.65, spacing: 8, wMax: 0.75, seed: 7 });
  B.outline(ink, body, { w: 1.5 });
  B.stroke(ink, curve, 2.2, { taper: 4 });
  // Thick carved underside lip from y = 700 to y = 710
  B.outline(
    ink,
    [
      [x0, y1],
      [x1, y1],
      [x1, y1 + lipThickness],
      [x0, y1 + lipThickness],
    ],
    { w: 1.4 },
  );
}

/** Cuts hairline travel paths for the last 12 fallen grains that land inside WINDOW. */
export function drawGrainPaths(
  ink: B.Ink,
  grains: readonly { u: number; x: number }[],
  n: number,
): void {
  const count = Math.min(n, grains.length);
  const start = Math.max(0, count - BOARD.lastPaths);
  const lipY = BOARD.y1 + BOARD.lipThickness;
  for (let i = start; i < count; i++) {
    const g = grains[i];
    if (g.x < WINDOW[0] || g.x >= WINDOW[1]) continue;
    const gx = xToBoard(g.x);
    const gy = uToBoard(g.u);
    B.stroke(ink, [[BOARD.x0, gy], [gx, gy]], 0.7, { taper: 2 });
    B.stroke(ink, [[gx, lipY], [gx, lipY + BOARD.dropLen]], 0.7, { taper: 2 });
  }
}

/** Engraves the F(x) label on the upper-right shoulder of the board. */
export function labelRampBoard(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "F(x)", BOARD.x1 - 54, BOARD.y0 + 28, {
    font: FONTS.roman,
    size: 20,
    italic: true,
  });
}
