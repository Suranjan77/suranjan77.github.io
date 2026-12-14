import { B, FONTS, Wash, engraveText } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { STRIP_SETTINGS, type SettingId } from "./model";

export const STRIP = {
  x0: 200,
  y0: 932,
  x1: 1040,
  y1: 976,
  detX: 1095,
  detY: 960,
} as const;

export function slotCentreX(index: number): number {
  const slotW = (STRIP.x1 - STRIP.x0) / STRIP_SETTINGS.length;
  return STRIP.x0 + (index + 0.5) * slotW;
}

export function formatDet(det: number): string {
  const neg = det < -1e-9;
  const val = Math.abs(det) < 1e-9 ? 0 : Math.abs(det);
  return (neg ? "−" : "") + val.toFixed(2);
}

const rectPoly = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export function drawStripFrame(ink: B.Ink, active: SettingId, det: number): void {
  const { x0, y0, x1, y1 } = STRIP;
  const slotW = (x1 - x0) / STRIP_SETTINGS.length;

  ink.group("strip-frame");
  // Outer and inner brass strip border
  B.outline(ink, rectPoly(x0, y0, x1, y1), { w: 1.8, seed: 61 });
  B.outline(ink, rectPoly(x0 + 3, y0 + 3, x1 - 3, y1 - 3), { w: 0.8, seed: 62 });

  // Corner rivets
  const rivets: [number, number][] = [
    [x0 + 10, y0 + 10],
    [x1 - 10, y0 + 10],
    [x0 + 10, y1 - 10],
    [x1 - 10, y1 - 10],
  ];
  for (let i = 0; i < rivets.length; i++) {
    B.outline(ink, B.ellipsePts(rivets[i][0], rivets[i][1], 2.5, 2.5, 0, 12), { w: 1.0, seed: 63 + i });
  }

  // Divider dots between the six slots
  for (let i = 1; i < STRIP_SETTINGS.length; i++) {
    const dx = x0 + i * slotW;
    B.outline(ink, B.ellipsePts(dx, (y0 + y1) / 2, 1.8, 1.8, 0, 10), { w: 1.2, seed: 70 + i });
  }

  // Double rule under the active setting (when not inside-out)
  const activeIdx = STRIP_SETTINGS.findIndex((s) => s.id === active);
  if (activeIdx >= 0) {
    const cx = slotCentreX(activeIdx);
    const half = slotW * 0.36;
    B.stroke(ink, [[cx - half, y1 - 9], [cx + half, y1 - 9]], 1.7, { taper: 3, seed: 81 });
    B.stroke(ink, [[cx - half + 6, y1 - 5], [cx + half - 6, y1 - 5]], 1.0, { taper: 3, seed: 82 });
  }

  // Density gauge swatch beside det A: spacing scales with clamp(|det|, 0.25, 4)
  const swatchX0 = STRIP.detX - 30;
  const swatchY0 = y0 + 6;
  const swatchX1 = STRIP.detX - 8;
  const swatchY1 = y1 - 6;
  const swatchPoly = rectPoly(swatchX0, swatchY0, swatchX1, swatchY1);
  B.outline(ink, swatchPoly, { w: 1.1, seed: 85 });

  const clampedDet = Math.max(0.25, Math.min(4, Math.abs(det)));
  const spacing = 4.5 * clampedDet;
  B.hatch(ink, [swatchPoly], {
    angle: -0.65,
    spacing,
    tone: () => 0.65,
    thr: 0.1,
    wMax: 1.2,
    seed: 86,
  });
}

export function drawStripText(ctx: CanvasRenderingContext2D, active: SettingId, det: number): void {
  if (det < -1e-9) {
    const barPoly = rectPoly(STRIP.detX - 4, STRIP.detY + 4, STRIP.detX + 148, STRIP.detY + 12);
    const path = B.toPath([barPoly]);
    const wash = new Wash({ scale: 1 });
    wash.add({
      path,
      polys: [barPoly],
      color: PIGMENT["linear-algebra"],
      alpha: 0.4,
      spill: 1.5,
      offset: [0, 0],
      seed: 91,
    });
    wash.draw(ctx, Infinity);
  }

  for (let i = 0; i < STRIP_SETTINGS.length; i++) {
    const s = STRIP_SETTINGS[i];
    const isActive = s.id === active;
    engraveText(ctx, s.label, slotCentreX(i), STRIP.y0 + 22, {
      font: FONTS.roman,
      size: 15,
      weight: isActive ? 700 : 400,
      track: 0.04,
      align: "center",
    });
  }

  engraveText(ctx, `det A = ${formatDet(det)}`, STRIP.detX, STRIP.detY, {
    font: FONTS.roman,
    size: 22,
    weight: 600,
    track: 0.03,
    align: "left",
  });

  if (det < -1e-9) {
    engraveText(ctx, "inside out", STRIP.detX, 982, {
      font: FONTS.roman,
      italic: true,
      size: 15,
      weight: 500,
      align: "left",
      color: PIGMENT["linear-algebra"],
    });
  }
}
