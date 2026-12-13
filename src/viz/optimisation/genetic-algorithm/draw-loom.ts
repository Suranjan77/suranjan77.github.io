import { B, FONTS, Wash, engraveText } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import type { GaGeneration, Individual } from "./model";

export const LOOM_BOX = [170, 700, 760, 940] as const;

const CARD_A = [195, 745, 345, 905] as const;
const CARD_B = [375, 745, 525, 905] as const;
const CARD_H = [575, 745, 735, 905] as const;

export function weavePreview(p1: Individual, p2: Individual): { easting: number; northing: number } {
  return { easting: p1.x, northing: p2.y };
}

function rectPoly(box: readonly [number, number, number, number]): [number, number][] {
  const [x0, y0, x1, y1] = box;
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

function makePath2D(poly: readonly (readonly number[])[]): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
  p.closePath();
  return p;
}

export function drawLoom(ink: B.Ink, wash: Wash, gen: GaGeneration): void {
  const [x0, y0, x1, y1] = LOOM_BOX;

  // Timber bench outer frame and header rule
  B.outline(ink, rectPoly(LOOM_BOX), { w: 1.6, vary: 0.14, grain: 0.04, step: 4 });
  B.stroke(
    ink,
    [
      [x0 + 12, y0 + 34],
      [x1 - 12, y0 + 34],
    ],
    0.85,
    { taper: 2, swell: false },
  );

  // Three coordinate cards
  for (const card of [CARD_A, CARD_B, CARD_H]) {
    B.outline(ink, rectPoly(card), { w: 1.2, vary: 0.12, grain: 0.03, step: 4 });
    const midX = (card[0] + card[2]) / 2;
    B.stroke(
      ink,
      [
        [midX, card[1] + 28],
        [midX, card[3] - 10],
      ],
      0.7,
      { taper: 1.5, swell: false },
    );
    B.stroke(
      ink,
      [
        [card[0] + 8, card[1] + 28],
        [card[2] - 8, card[1] + 28],
      ],
      0.75,
      { taper: 1.5, swell: false },
    );
  }

  // Two-parent weave strips on the Hatchling card
  const hMid = (CARD_H[0] + CARD_H[2]) / 2;
  const eastPoly = rectPoly([CARD_H[0] + 2, CARD_H[1] + 30, hMid - 1, CARD_H[3] - 2]);
  const northPoly = rectPoly([hMid + 1, CARD_H[1] + 30, CARD_H[2] - 2, CARD_H[3] - 2]);

  wash.add({
    path: makePath2D(eastPoly),
    polys: [eastPoly],
    color: PIGMENT.optimisation,
    alpha: 0.22,
    t0: 0,
    dur: 0.01,
    seed: 21,
  });
  wash.add({
    path: makePath2D(northPoly),
    polys: [northPoly],
    color: PIGMENT.blueGrey,
    alpha: 0.24,
    t0: 0,
    dur: 0.01,
    seed: 22,
  });

  // Shuttle threads: Parent 1 easting -> Hatchling easting; Parent 2 northing -> Hatchling northing
  const p1 = gen.pop[0];
  const p2 = gen.pop[1] ?? gen.pop[0];
  if (p1 && p2) {
    const aEastX = (CARD_A[0] + (CARD_A[0] + CARD_A[2]) / 2) / 2;
    const hEastX = (CARD_H[0] + hMid) / 2;
    B.stroke(
      ink,
      [
        [aEastX, CARD_A[3]],
        [aEastX, y1 - 14],
        [hEastX, y1 - 14],
        [hEastX, CARD_H[3]],
      ],
      1.15,
      { taper: 1.5, swell: false },
    );

    const bNorthX = ((CARD_B[0] + CARD_B[2]) / 2 + CARD_B[2]) / 2;
    const hNorthX = (hMid + CARD_H[2]) / 2;
    B.stroke(
      ink,
      [
        [bNorthX, CARD_B[3]],
        [bNorthX, y1 - 24],
        [hNorthX, y1 - 24],
        [hNorthX, CARD_H[3]],
      ],
      1.05,
      { taper: 1.5, swell: false },
    );
  }
}

export function drawLoomText(ctx: CanvasRenderingContext2D, gen: GaGeneration): void {
  const [x0, y0, x1] = LOOM_BOX;
  const p1 = gen.pop[0];
  const p2 = gen.pop[1] ?? gen.pop[0];
  if (!p1 || !p2) return;

  const child = weavePreview(p1, p2);

  engraveText(ctx, "Pedigree Loom", (x0 + x1) / 2, y0 + 24, {
    font: FONTS.roman,
    size: 18,
    weight: 600,
    track: 0.1,
  });

  const cards: readonly { box: readonly [number, number, number, number]; title: string; e: number; n: number }[] = [
    { box: CARD_A, title: "Parent 1", e: p1.x, n: p1.y },
    { box: CARD_B, title: "Parent 2", e: p2.x, n: p2.y },
    { box: CARD_H, title: "Hatchling", e: child.easting, n: child.northing },
  ];

  for (const c of cards) {
    const [cx0, cy0, cx1] = c.box;
    const midX = (cx0 + cx1) / 2;
    engraveText(ctx, c.title, midX, cy0 + 20, {
      font: FONTS.roman,
      size: 14,
      weight: 600,
      track: 0.05,
    });
    engraveText(ctx, "E", (cx0 + midX) / 2, cy0 + 58, {
      font: FONTS.roman,
      size: 12,
      weight: 600,
    });
    engraveText(ctx, c.e.toFixed(2), (cx0 + midX) / 2, cy0 + 86, {
      font: FONTS.roman,
      size: 14,
      weight: 500,
    });
    engraveText(ctx, "N", (midX + cx1) / 2, cy0 + 58, {
      font: FONTS.roman,
      size: 12,
      weight: 600,
    });
    engraveText(ctx, c.n.toFixed(2), (midX + cx1) / 2, cy0 + 86, {
      font: FONTS.roman,
      size: 14,
      weight: 500,
    });
  }
}
