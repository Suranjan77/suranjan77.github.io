import type { Vec2 } from "@/viz/kit/math/vec";
import { B, borderInk, engraveText, FONTS, Wash, writeScript } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { LAYOUT } from "./layout";
import { predict, type Line } from "./model";

function circlePoly(cx: number, cy: number, r: number, segs = 28): number[][] {
  return Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

function rectPath(x0: number, y0: number, x1: number, y1: number): Path2D {
  const p = new Path2D();
  p.moveTo(x0, y0);
  p.lineTo(x1, y0);
  p.lineTo(x1, y1);
  p.lineTo(x0, y1);
  p.closePath();
  return p;
}

/** Static border for the outlier witness inset. */
export function drawInsetFrame(ink: B.Ink): void {
  const [x0, y0, x1, y1] = LAYOUT.inset;
  ink.group("inset-frame");
  borderInk(ink, [x0, y0, x1, y1], { gap: 5 });
}

/** Dynamic magnified inset: the rust-rimmed round and its residual square drawn large. */
export function drawInsetDynamic(ink: B.Ink, wash: Wash | null, outlier: Vec2, line: Line): void {
  const [x0, y0, x1, y1] = LAYOUT.inset;
  const miss = Math.abs(outlier[1] - predict(line, outlier[0]));

  ink.group("inset-body");
  // Magnified rust-rimmed round on the left of the inset.
  const rx = x0 + 82;
  const ry = (y0 + y1) / 2 + 12;
  const rr = 34;
  B.outline(ink, circlePoly(rx, ry, rr, 32), { w: 2.4, light: [-0.6, -0.7], seed: 101 });
  for (let i = 1; i <= 5; i++) {
    B.outline(ink, circlePoly(rx, ry, (rr * i) / 6, 24), { w: 0.6, vary: 0.2, seed: 101 + i });
  }

  // Magnified residual square on the right: side grows visibly with |miss|, capped neatly to the box.
  const sidePx = Math.min(118, Math.max(16, miss * 42));
  const sqX0 = x0 + 162;
  const sqY0 = Math.round((y0 + y1) / 2 + 12 - sidePx / 2);
  const sqX1 = sqX0 + sidePx;
  const sqY1 = sqY0 + sidePx;
  const poly = [[sqX0, sqY0], [sqX1, sqY0], [sqX1, sqY1], [sqX0, sqY1]];

  B.outline(ink, poly, { w: 1.9, light: [-0.6, -0.7], seed: 120 });
  B.hatch(ink, [poly], {
    angle: -0.55,
    spacing: 6,
    tone: () => 0.44,
    thr: 0.1,
    wMax: 1.0,
    seed: 125,
  });

  // Short witness brace linking round to square.
  B.stroke(ink, [[rx + rr + 8, ry], [sqX0 - 8, ry]], 0.85);

  if (wash) {
    wash.add({
      path: rectPath(sqX0, sqY0, sqX1, sqY1),
      polys: [poly],
      color: PIGMENT["classical-ml"],
      alpha: 0.36,
      t0: 0,
      dur: 0.01,
      spill: 1.5,
      offset: [1, 1],
      seed: 130,
    });
  }
}

/** Shared arithmetic readout for the outlier witness (canvas + live region). */
export function insetReadout(outlier: Vec2, line: Line): { sideText: string; areaText: string; spoken: string } {
  const miss = Math.abs(outlier[1] - predict(line, outlier[0]));
  const area = miss * miss;
  const sideText = `side ${miss.toFixed(2)}`;
  const areaText = `${miss.toFixed(2)} × ${miss.toFixed(2)} = ${area.toFixed(2)}`;
  return {
    sideText,
    areaText,
    spoken: `Far round: girth ${outlier[0].toFixed(1)}, age ${Math.round(outlier[1] * 10)} years; miss ${miss.toFixed(2)}, square area ${area.toFixed(2)}`,
  };
}

/** Engraved title and arithmetic inside the outlier witness box. */
export function drawInsetLabels(ctx: CanvasRenderingContext2D, outlier: Vec2, line: Line): void {
  const [x0, y0, x1, y1] = LAYOUT.inset;
  const cx = (x0 + x1) / 2;
  const { sideText, areaText } = insetReadout(outlier, line);

  engraveText(ctx, "THE FAR ROUND", cx, y0 + 24, { font: FONTS.roman, size: 13, track: 0.14 });
  engraveText(ctx, sideText, x1 - 125, (y0 + y1) / 2 - 4, { font: FONTS.roman, size: 16, weight: 600, track: 0.04 });
  writeScript(ctx, areaText, x1 - 125, (y0 + y1) / 2 + 28, { size: 22 });
  engraveText(ctx, `girth ${outlier[0].toFixed(1)} · ${Math.round(outlier[1] * 10)} yrs`, x0 + 82, y1 - 16, {
    font: FONTS.roman,
    size: 12,
    italic: true,
  });
}
