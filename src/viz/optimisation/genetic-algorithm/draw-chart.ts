import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { ruggedLoss } from "../landscapes-and-local-search/model";
import { RINGED_COUNT, type GaGeneration } from "./model";

export const CHART_BOX = [140, 120, 1380, 960] as const;

export function toChartX(x: number): number {
  return CHART_BOX[0] + ((x + 2.5) / 5.0) * (CHART_BOX[2] - CHART_BOX[0]);
}

export function toChartY(y: number): number {
  return CHART_BOX[3] - ((y + 2.1) / 4.2) * (CHART_BOX[3] - CHART_BOX[1]);
}

export function birdSpan(loss: number): number {
  const t = Math.max(0, Math.min(1, (loss - 0.4) / (2.6 - 0.4)));
  return 13 - t * 8;
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

export function drawNightChart(ink: B.Ink, wash: Wash, gen: GaGeneration): void {
  const [x0, y0, x1, y1] = CHART_BOX;

  // Outer chart frame
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.5, vary: 0.14, grain: 0.04, step: 4 },
  );

  // Faint hollow hachures across a 28 x 18 grid where ruggedLoss < 1.65
  const cols = 28;
  const rows = 18;
  for (let iy = 0; iy < rows; iy++) {
    const wy = y0 + ((iy + 0.5) / rows) * (y1 - y0);
    const dy = 2.1 - ((wy - y0) / (y1 - y0)) * 4.2;
    for (let ix = 0; ix < cols; ix++) {
      const wx = x0 + ((ix + 0.5) / cols) * (x1 - x0);
      const dx = -2.5 + ((wx - x0) / (x1 - x0)) * 5.0;
      const loss = ruggedLoss(dx, dy);
      if (loss >= 1.65) continue;
      const depth = Math.max(0, Math.min(1, (1.65 - loss) / 1.25));
      const len = 7 + depth * 12;
      const w = 0.45 + depth * 0.55;
      B.stroke(
        ink,
        [
          [wx - len * 0.5, wy + len * 0.32],
          [wx + len * 0.5, wy - len * 0.32],
        ],
        w,
        { taper: 1.5, swell: false },
      );
      if (depth > 0.55) {
        B.stroke(
          ink,
          [
            [wx - len * 0.38, wy - len * 0.25],
            [wx + len * 0.38, wy + len * 0.25],
          ],
          w * 0.78,
          { taper: 1.5, swell: false },
        );
      }
    }
  }

  // Thirty-two stars as engraved birds, sized and weighted by fitness
  gen.pop.forEach((ind, idx) => {
    const wx = toChartX(ind.x);
    const wy = toChartY(ind.y);
    const span = birdSpan(ind.loss);
    const weight = 0.8 + ((span - 5) / 8) * 1.1;

    // Left wing
    B.stroke(
      ink,
      [
        [wx - span, wy - span * 0.38],
        [wx - span * 0.48, wy - span * 0.55],
        [wx, wy + span * 0.08],
      ],
      weight,
      { taper: 1.5, swell: true },
    );

    // Right wing
    B.stroke(
      ink,
      [
        [wx, wy + span * 0.08],
        [wx + span * 0.48, wy - span * 0.55],
        [wx + span, wy - span * 0.38],
      ],
      weight,
      { taper: 1.5, swell: true },
    );

    // Body dot
    const body = B.ellipsePts(wx, wy + span * 0.1, Math.max(1.4, span * 0.16), Math.max(1.4, span * 0.16), 0, 10);
    B.outline(ink, body, { w: Math.max(0.8, weight * 0.7), vary: 0.08, grain: 0.02, step: 3 });

    // Top four best lines ringed in accent
    if (idx < RINGED_COUNT) {
      const r = span + 7;
      const ring = B.ellipsePts(wx, wy, r, r, 0, 28);
      wash.add({
        path: makePath2D(ring),
        polys: [ring],
        color: PIGMENT.optimisation,
        alpha: 0.22,
        t0: 0,
        dur: 0.01,
        seed: 10 + idx,
      });
      B.outline(ink, ring, { w: 1.45, vary: 0.14, grain: 0.03, step: 3 });
    }
  });
}
