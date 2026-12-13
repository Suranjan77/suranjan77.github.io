import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { normalPdf } from "@/viz/kit/math/stats";
import { SACK_COUNT, TALLY_COLS, parentOf, sackWeights, tallyBins, type GrainId } from "./model";

export const WALL = {
  x0: 1430,
  y0: 130,
  x1: 1830,
  y1: 830,
  plotX0: 1456,
  plotX1: 1804,
  baseY: 685,
  maxH: 465,
  sigmaLabelY: 722,
  barX0: 1520,
  barParentY: 758,
  barTallyY: 796,
  barFullW: 220,
} as const;

export const RED_CHALK = "#a83226";

export interface WallGeometry {
  bellPoints: [number, number][];
  sigmaText: string;
  tallyBarW: number;
  ratioText: string;
}

/** Expected bin count under N(μ, σ²/n) for a single tally column of width 1/TALLY_COLS. */
export function expectedColCount(x: number, mu: number, sd: number, n: number): number {
  const s = sd / Math.sqrt(n);
  if (s <= 0) return 0;
  return (SACK_COUNT / TALLY_COLS) * normalPdf(x, mu, s);
}

/** Width of the tally spread bar relative to WALL.barFullW (220 / √n). */
export function spreadBarWidth(n: number): number {
  return WALL.barFullW / Math.sqrt(Math.max(1, n));
}

/** Cut the plaster wall frame, 48-column chalk tallies, Wash shading and spread bar into `ink` / `wash`. */
export function drawChalkWall(
  ink: B.Ink,
  wash: Wash,
  opts: { wallOpen: boolean; grain: GrainId; scoops: number },
): WallGeometry {
  const { x0, y0, x1, y1, plotX0, plotX1, baseY, maxH, barX0, barParentY, barTallyY, barFullW } = WALL;
  const parent = parentOf(opts.grain);
  const targetSd = parent.sd / Math.sqrt(Math.max(1, opts.scoops));

  // Plaster wall frame and baseline axis.
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.8 });
  B.stroke(ink, [[plotX0 - 6, baseY], [plotX1 + 6, baseY]], 1.4, { taper: 2 });

  const bellPoints: [number, number][] = [];
  const tallyBarW = spreadBarWidth(opts.scoops);
  const ratioText = `${Math.sqrt(opts.scoops).toFixed(1)}× narrower`;
  const sigmaText = `σ/√${opts.scoops} = ${targetSd.toFixed(3)}`;

  if (!opts.wallOpen) {
    return { bellPoints, sigmaText, tallyBarW, ratioText };
  }

  const weights = sackWeights(opts.grain, opts.scoops);
  const bins = tallyBins(weights, TALLY_COLS);
  const showBell = opts.scoops >= 5;
  const expectedPeak = showBell ? expectedColCount(parent.mean, parent.mean, parent.sd, opts.scoops) : 0;
  const scaleMax = Math.max(1, bins.maxCount, expectedPeak);
  const colW = (plotX1 - plotX0) / TALLY_COLS;

  // Tally columns: stacked horizontal chalk strokes per column.
  const washPoly: [number, number][] = [[plotX0, baseY]];
  for (let c = 0; c < TALLY_COLS; c++) {
    const count = bins.counts[c];
    const cx0 = plotX0 + c * colW + 0.9;
    const cx1 = plotX0 + (c + 1) * colW - 0.9;
    const h = (count / scaleMax) * maxH;
    washPoly.push([plotX0 + c * colW, baseY - h], [plotX0 + (c + 1) * colW, baseY - h]);
    if (count <= 0) continue;
    const strokes = Math.max(1, Math.round((count / scaleMax) * 30));
    for (let k = 0; k < strokes; k++) {
      const y = baseY - 3 - ((k + 0.5) / strokes) * Math.max(4, h - 4);
      B.stroke(ink, [[cx0, y], [cx1, y - 0.8]], 1.1, { taper: 1 });
    }
  }
  washPoly.push([plotX1, baseY]);

  if (showBell) {
    wash.add({ polys: [washPoly], color: PIGMENT.probability, alpha: 0.22 });
    const samples = 96;
    for (let i = 0; i <= samples; i++) {
      const xVal = i / samples;
      const expected = expectedColCount(xVal, parent.mean, parent.sd, opts.scoops);
      const px = plotX0 + xVal * (plotX1 - plotX0);
      const py = baseY - (expected / scaleMax) * maxH;
      bellPoints.push([px, py]);
    }
  }

  // Spread-comparison bars at n = 30 (parent σ vs tally σ/√30).
  if (opts.scoops === 30) {
    B.stroke(ink, [[barX0, barParentY], [barX0 + barFullW, barParentY]], 1.8, { taper: 2 });
    B.stroke(ink, [[barX0, barParentY - 6], [barX0, barParentY + 6]], 1.2, { taper: 1 });
    B.stroke(ink, [[barX0 + barFullW, barParentY - 6], [barX0 + barFullW, barParentY + 6]], 1.2, { taper: 1 });

    B.stroke(ink, [[barX0, barTallyY], [barX0 + tallyBarW, barTallyY]], 2.2, { taper: 2 });
    B.stroke(ink, [[barX0, barTallyY - 6], [barX0, barTallyY + 6]], 1.2, { taper: 1 });
    B.stroke(ink, [[barX0 + tallyBarW, barTallyY - 6], [barX0 + tallyBarW, barTallyY + 6]], 1.2, { taper: 1 });
  }

  return { bellPoints, sigmaText, tallyBarW, ratioText };
}
