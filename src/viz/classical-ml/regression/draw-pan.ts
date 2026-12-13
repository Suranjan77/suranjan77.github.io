import type { Vec2 } from "@/viz/kit/math/vec";
import { B, borderInk, engraveText, FONTS, Wash, writeScript } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { LAYOUT } from "./layout";
import { OUTLIER_INDEX, residuals, squaredError, type Line } from "./model";

function rectPath(x0: number, y0: number, x1: number, y1: number): Path2D {
  const p = new Path2D();
  p.moveTo(x0, y0);
  p.lineTo(x1, y0);
  p.lineTo(x1, y1);
  p.lineTo(x0, y1);
  p.closePath();
  return p;
}

/** Static frame for the weighing pan panel and its two action plaques. */
export function drawPanFrame(ink: B.Ink): void {
  const [x0, y0, x1, y1] = LAYOUT.pan;
  ink.group("pan-frame");
  borderInk(ink, [x0, y0, x1, y1], { gap: 5 });

  // Brass weighing pan bowl suspended by two chains.
  const cx = (x0 + x1) / 2;
  const lipY = y0 + 114;
  const bowlL = x0 + 52;
  const bowlR = x1 - 52;
  const hookY = y0 + 24;

  // Suspension chains
  B.stroke(ink, [[cx, hookY], [bowlL + 16, lipY]], 1.1);
  B.stroke(ink, [[cx, hookY], [bowlR - 16, lipY]], 1.1);
  B.stroke(ink, [[cx - 12, hookY], [cx + 12, hookY]], 1.6);

  // Curved brass pan dish
  const bowlPts: number[][] = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const px = bowlL + (bowlR - bowlL) * u;
    const sag = Math.sin(u * Math.PI) * 32;
    bowlPts.push([px, lipY + sag]);
  }
  B.stroke(ink, [[bowlL, lipY], [bowlR, lipY]], 2.0);
  B.stroke(ink, bowlPts, 2.2);
  // Subtle shading inside the brass bowl
  const bowlPoly = [[bowlL, lipY], ...bowlPts.slice().reverse()];
  B.hatch(ink, [bowlPoly], { angle: 0.25, spacing: 6.5, tone: () => 0.32, thr: 0.1, wMax: 0.9, seed: 17 });

  // Two engraved action plaques beneath the pan: "Step downhill" and "Least squares".
  for (const [bx0, by0, bx1, by1] of [LAYOUT.btnLinearStep, LAYOUT.btnLeastSquares]) {
    B.outline(ink, [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], { w: 1.5 });
    B.outline(ink, [[bx0 + 3, by0 + 3], [bx1 - 3, by0 + 3], [bx1 - 3, by1 - 3], [bx0 + 3, by1 - 3]], { w: 0.55 });
  }
}

/** Dynamic squares piled inside the weighing pan, proportional to each round's miss. */
export function drawPanPile(ink: B.Ink, wash: Wash | null, rounds: readonly Vec2[], line: Line): void {
  const [x0, y0, x1] = LAYOUT.pan;
  const lipY = y0 + 112;
  const bowlL = x0 + 68;
  const bowlR = x1 - 68;
  const res = residuals(rounds, line);

  ink.group("pan-pile");
  // Lay the residual squares side by side along the pan rim, wrapping to a second tier if wide.
  const unitPx = 22;
  let curX = bowlL;
  let baseY = lipY;
  let rowMaxH = 0;

  res.forEach((r, idx) => {
    const side = Math.min(54, Math.max(4, Math.abs(r) * unitPx));
    if (curX + side > bowlR) {
      curX = bowlL + 10;
      baseY -= rowMaxH + 4;
      rowMaxH = 0;
    }
    const sx0 = curX;
    const sx1 = curX + side;
    const sy0 = Math.max(y0 + 32, baseY - side);
    const sy1 = baseY;
    curX += side + 4;
    rowMaxH = Math.max(rowMaxH, sy1 - sy0);

    const poly = [[sx0, sy0], [sx1, sy0], [sx1, sy1], [sx0, sy1]];
    const isOutlier = idx === OUTLIER_INDEX;
    B.outline(ink, poly, { w: isOutlier ? 1.5 : 0.9, seed: idx + 70 });
    B.hatch(ink, [poly], {
      angle: -0.4,
      spacing: 5.5,
      tone: () => (isOutlier ? 0.5 : 0.25),
      thr: 0.1,
      wMax: 0.85,
      seed: idx + 75,
    });

    if (wash) {
      wash.add({
        path: rectPath(sx0, sy0, sx1, sy1),
        polys: [poly],
        color: isOutlier ? PIGMENT["classical-ml"] : PIGMENT.buff,
        alpha: isOutlier ? 0.42 : 0.26,
        t0: 0,
        dur: 0.01,
        spill: 1.2,
        offset: [0.8, 0.8],
        seed: idx + 80,
      });
    }
  });
}

/** Shared readout lines for the weighing pan (canvas + live region). */
export function panReadout(rounds: readonly Vec2[], line: Line): { totalText: string; eqText: string; spoken: string } {
  const total = squaredError(rounds, line);
  const totalText = `total area ${total.toFixed(2)}`;
  const eqText = `slope ${line.slope.toFixed(2)}  ·  intercept ${line.intercept.toFixed(2)}`;
  return {
    totalText,
    eqText,
    spoken: `Weighing pan: ${totalText}; ${eqText}`,
  };
}

/** Engraved lettering on the pan lip, slope/intercept beneath, and button captions. */
export function drawPanLabels(ctx: CanvasRenderingContext2D, rounds: readonly Vec2[], line: Line): void {
  const [x0, y0, x1] = LAYOUT.pan;
  const cx = (x0 + x1) / 2;
  const { totalText, eqText } = panReadout(rounds, line);

  engraveText(ctx, "WEIGHING PAN", cx, y0 + 20, { font: FONTS.roman, size: 13, track: 0.14 });
  engraveText(ctx, totalText, cx, y0 + 137, { font: FONTS.roman, size: 17, weight: 600, track: 0.06 });
  writeScript(ctx, eqText, cx, y0 + 174, { size: 22 });

  const [s0, sy0, s1, sy1] = LAYOUT.btnLinearStep;
  engraveText(ctx, "Step downhill", (s0 + s1) / 2, (sy0 + sy1) / 2 + 5, {
    font: FONTS.roman,
    size: 14,
    weight: 600,
    track: 0.06,
  });
  const [l0, ly0, l1, ly1] = LAYOUT.btnLeastSquares;
  engraveText(ctx, "Least squares", (l0 + l1) / 2, (ly0 + ly1) / 2 + 5, {
    font: FONTS.roman,
    size: 14,
    weight: 600,
    track: 0.06,
  });
}
