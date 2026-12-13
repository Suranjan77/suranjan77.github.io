// draw-inset.ts — Fig. 3 cut panel at [1560, 150, 1834, 420] (step 6 only): five equally
// spaced drops from a flat u-line meeting the bimodal F(x) curve and landing at unequal
// gaps on a little x-axis below. Pure: strokes into a B.Ink, no DOM.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { INSET_US, WINDOW, distributions } from "./model";

export const INSET = {
  x0: 1560,
  y0: 150,
  x1: 1834,
  y1: 420,
  plotX0: 1600,
  plotX1: 1825,
  plotY0: 195,
  plotY1: 355,
  axisY: 375,
  samples: 60,
  dotR: 2.2,
} as const;

/** Maps x in WINDOW [-4, 4] to inset plot x in [1600, 1825]. */
export const xInInset = (x: number): number =>
  INSET.plotX0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (INSET.plotX1 - INSET.plotX0);

/** Maps u in [0, 1] to inset plot y (0 at 355, 1 at 195). */
export const yInInset = (u: number): number => INSET.plotY1 - u * (INSET.plotY1 - INSET.plotY0);

/** Cuts the panel frame (1), u-line (1), x-axis (1), bimodal F(x) curve (1), and 5 drops × 3 entries = 19 entries. */
export function drawInset(ink: B.Ink): void {
  const { x0, y0, x1, y1, plotX0, plotX1, plotY0, plotY1, axisY, samples, dotR } = INSET;
  const d = distributions.bimodal;

  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.4 },
  );
  B.stroke(ink, [[plotX0, plotY0], [plotX0, plotY1]], 1.0, { taper: 2 });
  B.stroke(ink, [[plotX0, axisY], [plotX1, axisY]], 1.2, { taper: 2 });

  const curve: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / samples;
    curve.push([xInInset(x), yInInset(d.cdf(x))]);
  }
  B.stroke(ink, curve, 1.6, { taper: 3 });

  for (const u of INSET_US) {
    const lx = xInInset(d.quantile(u));
    const ly = yInInset(u);
    B.stroke(ink, [[plotX0, ly], [lx, ly]], 0.85, { taper: 2 });
    B.stroke(ink, [[lx, ly], [lx, axisY]], 0.85, { taper: 2 });
    ink.dot(lx, axisY, dotR);
  }
}

/** Engraves the panel title and caption inside the Fig. 3 frame. */
export function labelInset(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "Fig. 3", INSET.x0 + 14, INSET.y0 + 24, {
    font: FONTS.roman,
    size: 16,
    italic: true,
    align: "left",
  });
  engraveText(ctx, "equal drops, unequal landings", (INSET.x0 + INSET.x1) / 2, INSET.y1 - 16, {
    font: FONTS.roman,
    size: 14,
    italic: true,
  });
}
