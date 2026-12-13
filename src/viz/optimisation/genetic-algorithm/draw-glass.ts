import { B, FONTS, Wash, engraveText } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export const GLASS = {
  cx: 1620,
  cy: 620,
  halfW: 90,
  halfH: 60,
  maxDiv: 1.25,
} as const;

const FLOOR_Y = GLASS.cy + GLASS.halfH - 8; // 672
const RIM_Y = GLASS.cy - GLASS.halfH + 14; // 574

export function sandFillFraction(diversity: number): number {
  return Math.max(0, Math.min(1, diversity / GLASS.maxDiv));
}

export function sandLineY(diversity: number): number {
  const frac = sandFillFraction(diversity);
  return FLOOR_Y - frac * (FLOOR_Y - RIM_Y);
}

function halfWidthAtY(y: number): number {
  const t = Math.max(0, Math.min(1, (FLOOR_Y - y) / (FLOOR_Y - RIM_Y)));
  return GLASS.halfW * 0.72 + t * GLASS.halfW * 0.24;
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

export function drawDiversityGlass(ink: B.Ink, wash: Wash, diversity: number): void {
  const { cx, cy, halfW, halfH } = GLASS;
  const topY = cy - halfH + 8;
  const botY = cy + halfH;
  const topHW = halfW;
  const botHW = halfW * 0.72;

  // Shallow glass dish rim ellipse
  B.outline(ink, B.ellipsePts(cx, topY, topHW, 10, 0, 36), { w: 1.2, vary: 0.1, grain: 0.03, step: 4 });

  // Flared glass walls and flat base
  B.stroke(
    ink,
    [
      [cx - topHW, topY],
      [cx - botHW, botY],
      [cx + botHW, botY],
      [cx + topHW, topY],
    ],
    1.55,
    { taper: 1.5, swell: false },
  );

  // Side graduation ticks
  for (let i = 1; i <= 4; i++) {
    const ty = FLOOR_Y - (i / 4) * (FLOOR_Y - RIM_Y);
    const hw = halfWidthAtY(ty);
    B.stroke(
      ink,
      [
        [cx + hw - 7, ty],
        [cx + hw, ty],
      ],
      0.85,
      { taper: 1, swell: false },
    );
  }

  // Settling sand-line, hachures, and burnt-sienna wash bed
  const frac = sandFillFraction(diversity);
  const sy = sandLineY(diversity);
  const sandHW = halfWidthAtY(sy);

  B.stroke(
    ink,
    [
      [cx - sandHW + 3, sy],
      [cx + sandHW - 3, sy],
    ],
    1.3,
    { taper: 1.5, swell: false },
  );

  if (frac > 0.01) {
    const floorHW = halfWidthAtY(FLOOR_Y);
    const sandPoly: [number, number][] = [
      [cx - sandHW + 2, sy],
      [cx + sandHW - 2, sy],
      [cx + floorHW - 2, FLOOR_Y],
      [cx - floorHW + 2, FLOOR_Y],
    ];
    wash.add({
      path: makePath2D(sandPoly),
      polys: [sandPoly],
      color: PIGMENT.optimisation,
      alpha: 0.24,
      t0: 0,
      dur: 0.01,
      seed: 31,
    });

    for (let y = FLOOR_Y - 4; y > sy + 2; y -= 6) {
      const hw = halfWidthAtY(y) - 4;
      B.stroke(
        ink,
        [
          [cx - hw, y],
          [cx + hw, y],
        ],
        0.9,
        { taper: 1, swell: false },
      );
    }
  }
}

export function drawDiversityGlassText(ctx: CanvasRenderingContext2D, diversity: number): void {
  const { cx, cy, halfH } = GLASS;

  engraveText(ctx, "Diversity Glass", cx, cy - halfH - 12, {
    font: FONTS.roman,
    size: 16,
    weight: 600,
    track: 0.08,
  });

  engraveText(ctx, `spread ${diversity.toFixed(2)}`, cx, cy + halfH + 24, {
    font: FONTS.roman,
    size: 14,
    weight: 500,
    italic: true,
  });
}
