import { B } from "@/viz/plate/engine/index.js";
import { ruggedLoss } from "./model";

export const SURVEY_BOX = [140, 120, 1360, 900] as const;
export const LANTERN_R = 90;
export const CONTOUR_LEVELS = [0.65, 0.95, 1.25, 1.55, 1.85] as const;

export function toSurveyX(x: number): number {
  return 140 + ((x + 2.5) / 5.0) * 1220;
}

export function toSurveyY(y: number): number {
  return 900 - ((y + 2.1) / 4.2) * 780;
}

export function isLitByLanterns(
  wx: number,
  wy: number,
  lanterns: readonly (readonly [number, number])[],
  r = LANTERN_R,
): boolean {
  for (const [lx, ly] of lanterns) {
    if (Math.hypot(wx - lx, wy - ly) <= r) return true;
  }
  return false;
}

export interface ReliefHachure {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  weight: number;
  lit: boolean;
}

function clampBox(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function sampleReliefHachures(
  lanterns: readonly (readonly [number, number])[],
  cols = 36,
  rows = 24,
): ReliefHachure[] {
  const [bx0, by0, bx1, by1] = SURVEY_BOX;
  const out: ReliefHachure[] = [];
  const eps = 0.05;

  for (let ri = 0; ri < rows; ri++) {
    const y = -2.1 + ((ri + 0.5) / rows) * 4.2;
    const wy = toSurveyY(y);
    for (let ci = 0; ci < cols; ci++) {
      const x = -2.5 + ((ci + 0.5) / cols) * 5.0;
      const wx = toSurveyX(x);

      let minD = Infinity;
      for (const [lx, ly] of lanterns) {
        const d = Math.hypot(wx - lx, wy - ly);
        if (d < minD) minD = d;
      }
      const lit = minD <= LANTERN_R;

      const loss = ruggedLoss(x, y);
      const gx = (ruggedLoss(x + eps, y) - ruggedLoss(x - eps, y)) / (2 * eps);
      const gy = (ruggedLoss(x, y + eps) - ruggedLoss(x, y - eps)) / (2 * eps);
      // Screen y is inverted, so gradient in screen coords is (gx, -gy) and contour tangent is (gy, gx).
      const mag = Math.hypot(gy, gx) || 1;
      const tx = gy / mag;
      const ty = gx / mag;
      const nx = -ty;
      const ny = tx;

      if (lit) {
        const depth = Math.max(0, Math.min(1, (1.85 - loss) / 1.4));
        const weight = 0.55 + depth * 0.9;
        const halfLen = 9 + depth * 4;
        const x0 = clampBox(wx - tx * halfLen, bx0 + 2, bx1 - 2);
        const y0 = clampBox(wy - ty * halfLen, by0 + 2, by1 - 2);
        const x1 = clampBox(wx + tx * halfLen, bx0 + 2, bx1 - 2);
        const y1 = clampBox(wy + ty * halfLen, by0 + 2, by1 - 2);
        out.push({ x0, y0, x1, y1, weight, lit: true });

        if (loss < 1.3) {
          const ox = nx * 5;
          const oy = ny * 5;
          out.push({
            x0: clampBox(wx + ox - tx * (halfLen * 0.85), bx0 + 2, bx1 - 2),
            y0: clampBox(wy + oy - ty * (halfLen * 0.85), by0 + 2, by1 - 2),
            x1: clampBox(wx + ox + tx * (halfLen * 0.85), bx0 + 2, bx1 - 2),
            y1: clampBox(wy + oy + ty * (halfLen * 0.85), by0 + 2, by1 - 2),
            weight: Math.min(1.45, weight * 0.92),
            lit: true,
          });
        }
      } else if (minD <= LANTERN_R + 36) {
        const fade = 1 - (minD - LANTERN_R) / 36;
        const halfLen = 5 + fade * 4;
        out.push({
          x0: clampBox(wx - tx * halfLen, bx0 + 2, bx1 - 2),
          y0: clampBox(wy - ty * halfLen, by0 + 2, by1 - 2),
          x1: clampBox(wx + tx * halfLen, bx0 + 2, bx1 - 2),
          y1: clampBox(wy + ty * halfLen, by0 + 2, by1 - 2),
          weight: 0.32 + fade * 0.25,
          lit: false,
        });
      } else if (ci % 6 === 3 && ri % 6 === 3) {
        out.push({
          x0: clampBox(wx - 4, bx0 + 2, bx1 - 2),
          y0: wy,
          x1: clampBox(wx + 4, bx0 + 2, bx1 - 2),
          y1: wy,
          weight: 0.3,
          lit: false,
        });
      }
    }
  }

  return out;
}

export function drawSurvey(
  ink: B.Ink,
  lanterns: readonly (readonly [number, number])[],
): void {
  const [x0, y0, x1, y1] = SURVEY_BOX;
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.6, vary: 0.15, grain: 0.04, step: 4 },
  );

  // Corner survey registration ticks
  const tick = 14;
  const corners: [number, number, number, number][] = [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x1, y1, -1, -1],
    [x0, y1, 1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    B.stroke(
      ink,
      [
        [cx, cy + sy * 6],
        [cx + sx * tick, cy + sy * 6],
      ],
      0.8,
      { taper: 2, swell: false },
    );
    B.stroke(
      ink,
      [
        [cx + sx * 6, cy],
        [cx + sx * 6, cy + sy * tick],
      ],
      0.8,
      { taper: 2, swell: false },
    );
  }

  const hachures = sampleReliefHachures(lanterns);
  for (const h of hachures) {
    B.stroke(
      ink,
      [
        [h.x0, h.y0],
        [h.x1, h.y1],
      ],
      h.weight,
      { taper: 2, swell: false },
    );
  }
}
