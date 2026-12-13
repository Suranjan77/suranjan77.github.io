/**
 * draw-galley.ts — the typesetter's composing stick and its sorts.
 * Pure geometry + B.Ink + Wash + engraveText: lays loose single-character sorts
 * and fused wider ligature sorts (with a visible joined waist) along the galley
 * strip from x0 to x1, leaving bare gaps at spaces as the word boundary.
 */
import { B, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface GalleyRect {
  x0: number;
  x1: number;
  y: number;
  height: number;
}

export interface SortBox {
  token: string;
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  isSpace: boolean;
  isLigature: boolean;
}

function rectPath(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.moveTo(x, y);
  p.lineTo(x + w, y);
  p.lineTo(x + w, y + h);
  p.lineTo(x, y + h);
  p.closePath();
  return p;
}

/**
 * Compute world-space boxes for each sort on the composing stick.
 * Single characters stand on uniform narrow feet; fused ligatures are wider
 * than a single sort yet tighter than their separate letters, so the galley
 * visibly contracts leftwards as merges are cast. Spaces remain bare gaps.
 */
export function layoutGalley(
  tokens: readonly string[],
  rawLength: number,
  rect: GalleyRect,
): SortBox[] {
  const pad = 26;
  const usable = Math.max(120, rect.x1 - rect.x0 - pad * 2);
  const gap = 4;
  const nRaw = Math.max(1, rawLength);
  const unit = (usable - gap * Math.max(0, nRaw - 1)) / nRaw;
  const top = rect.y - rect.height / 2;
  const out: SortBox[] = [];
  let cx = rect.x0 + pad;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const isSpace = tok === " ";
    const isLigature = !isSpace && tok.length > 1;
    const w = isSpace
      ? Math.max(14, unit * 0.65)
      : isLigature
        ? Math.max(unit * 1.35, unit * (0.68 * tok.length + 0.28))
        : Math.max(14, unit);
    out.push({
      token: tok,
      index: i,
      x: cx,
      y: top,
      w,
      h: rect.height,
      isSpace,
      isLigature,
    });
    cx += w + gap;
  }
  return out;
}

/**
 * Engrave the composing stick rail, bed hatching, brass end-stops, and every
 * sort standing on its own foot. Fused ligatures carry a visible joined waist
 * and receive the accent Wash.
 */
export function drawGalley(
  ink: B.Ink,
  wash: Wash,
  boxes: readonly SortBox[],
  rect: GalleyRect,
): void {
  const top = rect.y - rect.height / 2 - 14;
  const bot = rect.y + rect.height / 2 + 16;
  const stickPoly: [number, number][] = [
    [rect.x0, top],
    [rect.x1, top],
    [rect.x1, bot],
    [rect.x0, bot],
  ];

  ink.group("galley-stick");
  // Outer composing stick rail
  B.outline(ink, stickPoly, { w: 2.3, light: [-0.6, -0.7], seed: 11 });
  // Lower flange / lip that sorts stand on
  const lipY = rect.y + rect.height / 2 + 4;
  B.stroke(ink, [[rect.x0 + 8, lipY], [rect.x1 - 8, lipY]], 1.6);
  // Subtle horizontal bed hatching inside the empty stick
  B.hatch(ink, [stickPoly], {
    angle: 0,
    spacing: 9,
    tone: () => 0.16,
    thr: 0.1,
    wMax: 0.65,
    seed: 12,
  });
  // Left brass end-stop
  const leftStop: [number, number][] = [
    [rect.x0 + 4, top + 4],
    [rect.x0 + 18, top + 4],
    [rect.x0 + 18, bot - 4],
    [rect.x0 + 4, bot - 4],
  ];
  B.outline(ink, leftStop, { w: 1.6, seed: 13 });
  B.hatch(ink, [leftStop], { angle: -0.7, spacing: 5, tone: () => 0.55, thr: 0.1, wMax: 1.0, seed: 14 });

  // Sliding composing knee at the right end of the last sort
  const last = boxes[boxes.length - 1];
  const kneeX = last ? Math.min(rect.x1 - 18, last.x + last.w + 8) : rect.x0 + 26;
  const knee: [number, number][] = [
    [kneeX, top + 4],
    [kneeX + 12, top + 4],
    [kneeX + 12, bot - 4],
    [kneeX, bot - 4],
  ];
  B.outline(ink, knee, { w: 1.7, seed: 15 });
  B.hatch(ink, [knee], { angle: 0.7, spacing: 5, tone: () => 0.5, thr: 0.1, wMax: 1.0, seed: 16 });

  ink.group("galley-sorts");
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.isSpace) {
      // Bare gap: a fine floor tick showing the word boundary
      const mid = b.x + b.w / 2;
      B.stroke(ink, [[mid, lipY - 5], [mid, lipY]], 0.9);
      continue;
    }

    const x0 = b.x;
    const x1 = b.x + b.w;
    const y0 = b.y;
    const y1 = b.y + b.h;

    if (b.isLigature) {
      // Wider ligature sort with a visible joined waist pinched top and bottom
      const mx = (x0 + x1) / 2;
      const pinch = Math.min(6, b.h * 0.12);
      const waist = Math.min(6, b.w * 0.12);
      const poly: [number, number][] = [
        [x0, y0],
        [mx - waist, y0],
        [mx, y0 + pinch],
        [mx + waist, y0],
        [x1, y0],
        [x1, y1],
        [mx + waist, y1],
        [mx, y1 - pinch],
        [mx - waist, y1],
        [x0, y1],
      ];
      B.outline(ink, poly, { w: 1.9, light: [-0.6, -0.7], seed: 20 + i });
      // Foot line and subtle side bevel shading
      B.stroke(ink, [[x0 + 2, y1 - 5], [x1 - 2, y1 - 5]], 0.95);
      B.hatch(ink, [poly], {
        angle: -0.75,
        spacing: 7,
        tone: (px: number) => (px > x1 - 8 ? 0.45 : 0.18),
        thr: 0.14,
        wMax: 0.9,
        seed: 100 + i,
      });
      if (typeof Path2D !== "undefined") {
        wash.add({
          path: rectPath(x0 + 1, y0 + 1, b.w - 2, b.h - 2),
          polys: [poly],
          color: PIGMENT.llms,
          alpha: 0.26,
          t0: 0,
          dur: 0.01,
          spill: 2,
          seed: 30 + i,
        });
      }
    } else {
      // Single loose character sort standing on its own foot
      const poly: [number, number][] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
      B.outline(ink, poly, { w: 1.45, light: [-0.6, -0.7], seed: 20 + i });
      // Foot groove at the base of the sort
      B.stroke(ink, [[x0 + 2, y1 - 5], [x1 - 2, y1 - 5]], 0.8);
    }
  }
}

/** Engrave each sort's character(s) onto the canvas. */
export function drawGalleyLetters(
  ctx: CanvasRenderingContext2D,
  boxes: readonly SortBox[],
): void {
  for (const b of boxes) {
    if (b.isSpace) continue;
    const size = Math.max(13, Math.min(23, Math.floor((b.w - 6) / Math.max(1, b.token.length * 0.62))));
    engraveText(ctx, b.token, b.x + b.w / 2, b.y + b.h / 2 + size * 0.34, {
      font: FONTS.roman,
      size,
      weight: b.isLigature ? 600 : 500,
      track: 0.02,
      align: "center",
    });
  }
}
