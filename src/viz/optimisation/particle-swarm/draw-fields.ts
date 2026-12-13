import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { ruggedLoss } from "../landscapes-and-local-search/model";

export interface FieldsBounds {
  readonly rect: readonly [number, number, number, number]; // [140, 120, 1420, 980]
}

export interface FieldsRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly sampleCount: number;
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

/** Converts loss to grain richness in [0, 1]: deepest hollow (~0.43) -> 1, outer ridge (~2.4) -> 0. */
export function fieldRichness(x: number, y: number): number {
  const raw = (2.25 - ruggedLoss(x, y)) / 1.85;
  return Math.max(0, Math.min(1, raw));
}

/** Builds the static hedged-fields B.Ink (outer boundary, hedgerow subdivisions, and contour hachure
 *  driven by fieldRichness) and subtle warm Wash tinting the richest basins. No marker on GLOBAL_MIN. */
export function buildFields(bounds: FieldsBounds): FieldsRender {
  const [x0, y0, x1, y1] = bounds.rect;
  const width = x1 - x0;
  const height = y1 - y0;
  const ink = new B.Ink();
  const wash = new Wash();
  let sampleCount = 0;

  const toModelX = (px: number) => -2.5 + ((px - x0) / width) * 5.0;
  const toModelY = (py: number) => 2.1 - ((py - y0) / height) * 4.2;

  const fieldPoly: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];

  // Outer hedged field boundary
  B.outline(ink, fieldPoly, { w: 1.7, vary: 0.14, grain: 0.04, step: 4 });

  // Four crooked hedgerow dividers subdividing the patchwork of grain parcels
  const hedgerows: [number, number][][] = [
    [
      [x0 + width * 0.34, y0],
      [x0 + width * 0.33, y0 + height * 0.32],
      [x0 + width * 0.36, y0 + height * 0.66],
      [x0 + width * 0.35, y1],
    ],
    [
      [x0 + width * 0.68, y0],
      [x0 + width * 0.70, y0 + height * 0.38],
      [x0 + width * 0.67, y0 + height * 0.72],
      [x0 + width * 0.69, y1],
    ],
    [
      [x0, y0 + height * 0.42],
      [x0 + width * 0.34, y0 + height * 0.45],
      [x0 + width * 0.69, y0 + height * 0.39],
      [x1, y0 + height * 0.43],
    ],
    [
      [x0, y0 + height * 0.74],
      [x0 + width * 0.36, y0 + height * 0.71],
      [x0 + width * 0.67, y0 + height * 0.76],
      [x1, y0 + height * 0.73],
    ],
  ];

  for (const hedge of hedgerows) {
    B.stroke(ink, hedge, 1.05, { taper: 2, swell: false });
  }

  // Contour hachure driven directly by fieldRichness(mx, my)
  const tone = (px: number, py: number): number => {
    sampleCount++;
    return fieldRichness(toModelX(px), toModelY(py));
  };

  B.hatch(ink, [fieldPoly], {
    angle: -0.58,
    spacing: 10,
    tone,
    thr: 0.24,
    wMin: 0.22,
    wMax: 1.4,
    step: 10,
    seed: 17,
  });

  B.hatch(ink, [fieldPoly], {
    angle: 0.52,
    spacing: 12,
    tone,
    thr: 0.6,
    wMin: 0.2,
    wMax: 1.1,
    step: 10,
    seed: 29,
  });

  // Subtle warm Wash over the richest hollows (fieldRichness > 0.55)
  const cols = 12;
  const rows = 8;
  const cellW = width / cols;
  const cellH = height / rows;
  let washSeed = 40;
  for (let iy = 0; iy < rows; iy++) {
    const cy = y0 + (iy + 0.5) * cellH;
    for (let ix = 0; ix < cols; ix++) {
      const cx = x0 + (ix + 0.5) * cellW;
      const r = fieldRichness(toModelX(cx), toModelY(cy));
      if (r <= 0.55) continue;
      const rx = cellW * (0.52 + 0.16 * r);
      const ry = cellH * (0.52 + 0.16 * r);
      const blob = B.ellipsePts(cx, cy, rx, ry, 0, 20);
      wash.add({
        path: makePath2D(blob),
        polys: [blob],
        color: PIGMENT.optimisation,
        alpha: 0.14,
        t0: 0,
        dur: 0.01,
        seed: washSeed++,
      });
    }
  }

  ink.instant("main");
  return { ink, wash, sampleCount };
}
