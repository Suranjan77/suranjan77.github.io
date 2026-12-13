import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";

export const CRANK = {
  x0: 790,
  x1: 960,
  y: 900,
  maxSeason: 20,
} as const;

export function crankX(season: number): number {
  const clamped = Math.max(0, Math.min(CRANK.maxSeason, season));
  return CRANK.x0 + (clamped / CRANK.maxSeason) * (CRANK.x1 - CRANK.x0);
}

export function drawSeasonCrank(ink: B.Ink, season: number): void {
  const { x0, x1, y, maxSeason } = CRANK;

  // Horizontal crank rack rail
  B.stroke(
    ink,
    [
      [x0, y],
      [x1, y],
    ],
    1.5,
    { taper: 1.5, swell: false },
  );

  // 21 season ticks (0..20), taller at 0, 8, 12, 20
  for (let s = 0; s <= maxSeason; s++) {
    const tx = crankX(s);
    const major = s === 0 || s === 8 || s === 12 || s === 20;
    const h = major ? 11 : 6;
    B.stroke(
      ink,
      [
        [tx, y - h],
        [tx, y + h],
      ],
      major ? 1.25 : 0.75,
      { taper: 1, swell: false },
    );
  }

  // Brass crank handle arm + knob at current season
  const hx = crankX(season);
  B.stroke(
    ink,
    [
      [hx, y],
      [hx, y - 16],
    ],
    1.8,
    { taper: 1, swell: false },
  );
  B.outline(ink, B.ellipsePts(hx, y - 22, 7, 7, 0, 18), { w: 1.5, vary: 0.1, grain: 0.03, step: 3 });
  B.outline(ink, B.ellipsePts(hx, y, 4, 4, 0, 12), { w: 1.1, vary: 0.08, grain: 0.02, step: 3 });
}

export function drawSeasonCrankText(ctx: CanvasRenderingContext2D, season: number): void {
  const { x0, x1, y } = CRANK;
  const clamped = Math.max(0, Math.min(CRANK.maxSeason, Math.round(season)));

  engraveText(ctx, `Season ${clamped} of 20`, (x0 + x1) / 2, y - 36, {
    font: FONTS.roman,
    size: 15,
    weight: 600,
    track: 0.06,
  });

  for (const s of [0, 12, 20]) {
    engraveText(ctx, String(s), crankX(s), y + 26, {
      font: FONTS.roman,
      size: 12,
      weight: 500,
    });
  }
}
