import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";

export const WHEEL = {
  cx: 845,
  cy: 780,
  r: 58,
  min: 0.02,
  max: 0.85,
  from: (-3 * Math.PI) / 4,
  to: (3 * Math.PI) / 4,
} as const;

const PIN_X = 845;
const PIN_Y = 694;

function clampFrac(sigma: number): number {
  return Math.max(0, Math.min(1, (sigma - WHEEL.min) / (WHEEL.max - WHEEL.min)));
}

export function wheelAngle(sigma: number): number {
  return WHEEL.from + clampFrac(sigma) * (WHEEL.to - WHEEL.from);
}

export function jitterRadius(sigma: number): number {
  return 2 + clampFrac(sigma) * 20;
}

export function drawScatterWheel(ink: B.Ink, sigma: number): void {
  const { cx, cy, r, from, to } = WHEEL;

  // Outer brass rim and inner hub
  B.outline(ink, B.ellipsePts(cx, cy, r, r, 0, 44), { w: 1.6, vary: 0.14, grain: 0.03, step: 4 });
  B.outline(ink, B.ellipsePts(cx, cy, r - 6, r - 6, 0, 40), { w: 0.75, vary: 0.08, grain: 0.02, step: 4 });
  B.outline(ink, B.ellipsePts(cx, cy, 12, 12, 0, 20), { w: 1.3, vary: 0.1, grain: 0.03, step: 3 });

  // 7 radial scale notches along the dial arc
  for (let i = 0; i < 7; i++) {
    const a = from + (i / 6) * (to - from);
    const inner = i === 0 || i === 6 ? r - 14 : r - 10;
    B.stroke(
      ink,
      [
        [cx + Math.cos(a) * inner, cy + Math.sin(a) * inner],
        [cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5)],
      ],
      i === 0 || i === 6 ? 1.25 : 0.9,
      { taper: 1, swell: false },
    );
  }

  // Pointer needle from hub to rim at current sigma angle
  const angle = wheelAngle(sigma);
  B.stroke(
    ink,
    [
      [cx + Math.cos(angle) * 12, cy + Math.sin(angle) * 12],
      [cx + Math.cos(angle) * (r - 2), cy + Math.sin(angle) * (r - 2)],
    ],
    2.1,
    { taper: 1.5, swell: true },
  );

  // Hatchling pin and dashed jitter circle at (845, 694)
  B.outline(ink, B.ellipsePts(PIN_X, PIN_Y, 2.5, 2.5, 0, 10), { w: 1.2, vary: 0.06, grain: 0.02, step: 3 });
  const jr = jitterRadius(sigma);
  const dashes = 12;
  const step = (Math.PI * 2) / dashes;
  for (let i = 0; i < dashes; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.52;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 3; k++) {
      const a = a0 + (a1 - a0) * (k / 3);
      pts.push([PIN_X + Math.cos(a) * jr, PIN_Y + Math.sin(a) * jr]);
    }
    B.stroke(ink, pts, 0.95, { taper: 1, swell: false });
  }
}

export function drawScatterWheelText(ctx: CanvasRenderingContext2D, sigma: number): void {
  const { cx, cy, r, from, to } = WHEEL;

  engraveText(ctx, "Scatter", cx, cy - r - 52, {
    font: FONTS.roman,
    size: 16,
    weight: 600,
    track: 0.08,
  });

  engraveText(ctx, "0.02", cx + Math.cos(from) * (r + 22), cy + Math.sin(from) * (r + 22) + 4, {
    font: FONTS.roman,
    size: 12,
    weight: 500,
  });

  engraveText(ctx, "0.85", cx + Math.cos(to) * (r + 22), cy + Math.sin(to) * (r + 22) + 4, {
    font: FONTS.roman,
    size: 12,
    weight: 500,
  });

  engraveText(ctx, `σ ${sigma.toFixed(2)}`, cx, cy + 32, {
    font: FONTS.roman,
    size: 15,
    weight: 600,
  });
}
