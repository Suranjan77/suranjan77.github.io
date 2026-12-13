/**
 * draw-count-bar.ts — the count bar above the galley at y ≈ 220.
 * Its filled length is the current sort count relative to the uncompressed
 * character count; it shrinks leftwards as merges are cast, with the number
 * of sorts cut into its right end.
 */
import { B, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface CountBarRect {
  x0: number;
  x1: number;
  y: number;
  height: number;
}

export interface CountBarMetrics {
  fillX: number;
  ratio: number;
  label: string;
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

export function countBarMetrics(
  tokenCount: number,
  rawLength: number,
  rect: CountBarRect,
): CountBarMetrics {
  const ratio = Math.max(0, Math.min(1, tokenCount / Math.max(1, rawLength)));
  const fillX = rect.x0 + ratio * (rect.x1 - rect.x0);
  const label = `${tokenCount} ${tokenCount === 1 ? "sort" : "sorts"}`;
  return { fillX, ratio, label };
}

export function drawCountBar(
  ink: B.Ink,
  wash: Wash,
  tokenCount: number,
  rawLength: number,
  rect: CountBarRect,
): CountBarMetrics {
  const m = countBarMetrics(tokenCount, rawLength, rect);
  const top = rect.y - rect.height / 2;
  const bot = rect.y + rect.height / 2;

  ink.group("count-bar");
  // Full uncompressed rule frame
  const fullPoly: [number, number][] = [
    [rect.x0, top],
    [rect.x1, top],
    [rect.x1, bot],
    [rect.x0, bot],
  ];
  B.outline(ink, fullPoly, { w: 1.5, light: [-0.6, -0.7], seed: 41 });

  // Fine division ticks along the upper edge (one per 5 characters)
  const ticks = Math.max(1, Math.floor(rawLength / 5));
  for (let i = 1; i <= ticks; i++) {
    const tx = rect.x0 + ((i * 5) / Math.max(1, rawLength)) * (rect.x1 - rect.x0);
    if (tx < rect.x1 - 4) {
      B.stroke(ink, [[tx, top - 5], [tx, top]], 0.9);
    }
  }

  // Filled bar shrinking leftwards
  if (m.fillX > rect.x0 + 2) {
    const fillPoly: [number, number][] = [
      [rect.x0, top],
      [m.fillX, top],
      [m.fillX, bot],
      [rect.x0, bot],
    ];
    B.outline(ink, fillPoly, { w: 2.0, light: [-0.6, -0.7], seed: 42 });
    B.hatch(ink, [fillPoly], {
      angle: -0.65,
      spacing: 5.5,
      tone: () => 0.45,
      thr: 0.1,
      wMax: 1.15,
      seed: 43,
    });
    if (typeof Path2D !== "undefined") {
      wash.add({
        path: rectPath(rect.x0, top, m.fillX - rect.x0, rect.height),
        polys: [fillPoly],
        color: PIGMENT.llms,
        alpha: 0.24,
        t0: 0,
        dur: 0.01,
        spill: 2,
        seed: 44,
      });
    }
  }

  return m;
}

export function drawCountBarLabel(
  ctx: CanvasRenderingContext2D,
  metrics: CountBarMetrics,
  rawLength: number,
  rect: CountBarRect,
): void {
  const top = rect.y - rect.height / 2;
  engraveText(ctx, `SORTS ON THE GALLEY (OF ${rawLength} CHARACTERS)`, rect.x0, top - 12, {
    font: FONTS.roman,
    size: 14,
    weight: 600,
    track: 0.14,
    align: "left",
  });

  // Cut the sort count right at the end of the filled rule
  const atRightEdge = metrics.fillX > rect.x1 - 115;
  const tx = atRightEdge ? rect.x1 - 10 : metrics.fillX + 12;
  engraveText(ctx, metrics.label, tx, rect.y + 6, {
    font: FONTS.roman,
    size: 17,
    weight: 600,
    track: 0.08,
    align: atRightEdge ? "right" : "left",
  });
}
