import type { Vec2 } from "@/viz/kit/math/vec";
import { B, borderInk, engraveText, FONTS, Wash, writeScript } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { LAYOUT, shelfToWorld, weightToArrowTip, worldToShelf } from "./layout";
import {
  MAX_RING_WIDTH,
  accuracy,
  crossEntropy,
  labelOf,
  probability,
  surprise,
  weightPolar,
  type Classifier,
} from "./model";

function circlePoly(cx: number, cy: number, r: number, segs = 24): number[][] {
  return Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

function ovalPoly(cx: number, cy: number, rx: number, ry: number, segs = 16): number[][] {
  return Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

function circlePath(cx: number, cy: number, r: number, segs = 24): Path2D {
  const p = new Path2D();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

/** Clips the line w1*x1 + w2*x2 + b = 0 to the shelfPlot rectangle in world coordinates. */
export function boundarySegment(c: Classifier): [Vec2, Vec2] | null {
  const [px0, py0, px1, py1] = LAYOUT.shelfPlot;
  const [w1, w2] = c.w;
  if (Math.hypot(w1, w2) < 1e-6) return null;

  // Convert plot corners to shelf data coordinates.
  const [xMin, yMax] = worldToShelf([px0, py0]);
  const [xMax, yMin] = worldToShelf([px1, py1]);

  const hits: Vec2[] = [];
  const pushUnique = (pt: Vec2) => {
    if (!hits.some(([hx, hy]) => Math.hypot(hx - pt[0], hy - pt[1]) < 1e-4)) hits.push(pt);
  };

  // Intersect with x = xMin, x = xMax
  if (Math.abs(w2) > 1e-7) {
    for (const x of [xMin, xMax]) {
      const y = -(w1 * x + c.b) / w2;
      if (y >= yMin - 1e-6 && y <= yMax + 1e-6) pushUnique([x, y]);
    }
  }
  // Intersect with y = yMin, y = yMax
  if (Math.abs(w1) > 1e-7) {
    for (const y of [yMin, yMax]) {
      const x = -(w2 * y + c.b) / w1;
      if (x >= xMin - 1e-6 && x <= xMax + 1e-6) pushUnique([x, y]);
    }
  }
  if (hits.length < 2) return null;
  return [shelfToWorld(hits[0]), shelfToWorld(hits[1])];
}

/** Static nest shelf frame: tiered shelf border, plot divider, and logistic action plaques. */
export function drawShelfFrame(ink: B.Ink): void {
  const [x0, y0, x1, y1] = LAYOUT.shelf;
  const [px0, py0, px1, py1] = LAYOUT.shelfPlot;

  ink.group("shelf-frame");
  borderInk(ink, [x0, y0, x1, y1], { gap: 6 });

  // Inner plot box and tiered shelf plank line.
  B.outline(ink, [[px0, py0], [px1, py0], [px1, py1], [px0, py1]], { w: 1.2 });
  B.stroke(ink, [[px0, LAYOUT.shelfOrigin[1]], [px1, LAYOUT.shelfOrigin[1]]], 0.45);
  B.stroke(ink, [[LAYOUT.shelfOrigin[0], py0], [LAYOUT.shelfOrigin[0], py1]], 0.45);

  // Two engraved action plaques on the right side of the shelf: "Step downhill" and "Best fit".
  for (const [bx0, by0, bx1, by1] of [LAYOUT.btnLogisticStep, LAYOUT.btnBestFit]) {
    B.outline(ink, [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], { w: 1.5 });
    B.outline(ink, [[bx0 + 3, by0 + 3], [bx1 - 3, by0 + 3], [bx1 - 3, by1 - 3], [bx0 + 3, by1 - 3]], { w: 0.55 });
  }
}

export interface ShelfDynamicState {
  readonly baskets: readonly Vec2[];
  readonly classifier: Classifier;
  readonly showRings: boolean;
}

/** Dynamic shelf elements: graded hatch-likelihood hachure, p = 1/2 boundary, baskets, surprise rings, brass weight arrow. */
export function drawShelfDynamic(ink: B.Ink, wash: Wash | null, state: ShelfDynamicState): void {
  const { baskets, classifier, showRings } = state;
  const [px0, py0, px1, py1] = LAYOUT.shelfPlot;
  const plotPoly = [[px0 + 2, py0 + 2], [px1 - 2, py0 + 2], [px1 - 2, py1 - 2], [px0 + 2, py1 - 2]];

  // 1. Graded hachure of hatch-likelihood over the shelf — density follows p = σ(w·x + b).
  ink.group("shelf-hachure");
  const probTone = (wx: number, wy: number) => {
    const p = probability(classifier, worldToShelf([wx, wy]));
    return p * 0.72;
  };
  B.hatch(ink, [plotPoly], {
    angle: -0.62,
    spacing: 11,
    tone: probTone,
    thr: 0.14,
    wMax: 1.15,
    seed: 201,
  });
  B.hatch(ink, [plotPoly], {
    angle: 0.42,
    spacing: 14,
    tone: probTone,
    thr: 0.46,
    wMax: 0.9,
    seed: 202,
  });

  // 2. The p = 1/2 boundary cut heavier.
  ink.group("shelf-boundary");
  const seg = boundarySegment(classifier);
  if (seg) {
    B.stroke(ink, [seg[0], seg[1]], 2.6);
  }

  // 3. Surprise rings (when active) — concentric rings whose visual weight grows with −ln p(true class), capped.
  if (showRings) {
    ink.group("shelf-rings");
    baskets.forEach((pt, idx) => {
      const [wx, wy] = shelfToWorld(pt);
      const s = surprise(classifier, pt, labelOf(idx, baskets.length));
      const thickness = Math.min(MAX_RING_WIDTH, s * 4.5);
      if (thickness < 0.8) return;
      const ringCount = Math.min(5, Math.max(1, Math.round(thickness / 2.6)));
      for (let r = 1; r <= ringCount; r++) {
        const rad = 18 + r * 4.8;
        B.outline(ink, circlePoly(wx, wy, rad, 26), {
          w: Math.min(2.2, 0.7 + thickness * 0.12),
          seed: idx * 13 + r,
        });
      }
    });
  }

  // 4. Egg baskets — woven nest of eggs, hatched (class 1) or bare (class 0).
  ink.group("shelf-baskets");
  baskets.forEach((pt, idx) => {
    const [wx, wy] = shelfToWorld(pt);
    const hatched = labelOf(idx, baskets.length) === 1;
    const nestR = 14;

    // Woven nest rim
    B.outline(ink, circlePoly(wx, wy, nestR, 22), { w: hatched ? 1.8 : 1.3, seed: idx + 300 });
    // Two small eggs resting inside the nest
    const egg1 = ovalPoly(wx - 4.2, wy, 4.4, 5.6, 14);
    const egg2 = ovalPoly(wx + 4.2, wy + 1, 4.4, 5.6, 14);
    B.outline(ink, egg1, { w: 1.0, seed: idx + 320 });
    B.outline(ink, egg2, { w: 1.0, seed: idx + 340 });

    if (hatched) {
      // Cross-hatched eggs + rust Wash dab for class 1 (hatched).
      B.hatch(ink, [egg1, egg2], { angle: -0.5, spacing: 3.2, tone: () => 0.75, thr: 0.1, wMax: 0.9, seed: idx + 360 });
      if (wash) {
        wash.add({
          path: circlePath(wx, wy, nestR - 1),
          polys: [circlePoly(wx, wy, nestR - 1, 20)],
          color: PIGMENT["classical-ml"],
          alpha: 0.34,
          t0: 0,
          dur: 0.01,
          spill: 1.2,
          offset: [0.8, 0.8],
          seed: idx + 380,
        });
      }
    }
  });

  // 5. Inlaid brass weight arrow from the shelf's centroid to its draggable tip.
  ink.group("shelf-arrow");
  const [ox, oy] = LAYOUT.shelfOrigin;
  const [tx, ty] = weightToArrowTip(classifier.w);
  const dx = tx - ox;
  const dy = ty - oy;
  const len = Math.hypot(dx, dy);

  // Centroid pivot ring
  B.outline(ink, circlePoly(ox, oy, 6, 16), { w: 1.5 });
  if (len > 4) {
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    // Double-ruled brass shaft
    B.stroke(ink, [[ox + nx * 1.8, oy + ny * 1.8], [tx - ux * 12 + nx * 1.8, ty - uy * 12 + ny * 1.8]], 1.4);
    B.stroke(ink, [[ox - nx * 1.8, oy - ny * 1.8], [tx - ux * 12 - nx * 1.8, ty - uy * 12 - ny * 1.8]], 1.4);
    // Arrowhead
    const headBaseX = tx - ux * 16;
    const headBaseY = ty - uy * 16;
    const headPoly = [
      [tx, ty],
      [headBaseX + nx * 8, headBaseY + ny * 8],
      [headBaseX - nx * 8, headBaseY - ny * 8],
    ];
    B.outline(ink, headPoly, { w: 1.8 });
    B.hatch(ink, [headPoly], { angle: 0.4, spacing: 3.5, tone: () => 0.65, thr: 0.1, wMax: 0.9, seed: 410 });
  }
  // Tip handle ring
  B.outline(ink, circlePoly(tx, ty, 10, 20), { w: 1.6 });
}

/** Finds the basket with the largest surprise −ln p(true class). */
export function costliestBasket(baskets: readonly Vec2[], c: Classifier): { index: number; nats: number } {
  let bestIdx = 0;
  let bestNats = -1;
  baskets.forEach((pt, idx) => {
    const nats = surprise(c, pt, labelOf(idx, baskets.length));
    if (nats > bestNats) {
      bestNats = nats;
      bestIdx = idx;
    }
  });
  return { index: bestIdx, nats: bestNats };
}

/** Shared shelf readout (canvas + live region). */
export function shelfReadout(
  baskets: readonly Vec2[],
  c: Classifier,
  showRings: boolean,
): { lossText: string; accText: string; arrowText: string; worstText: string; spoken: string } {
  const loss = crossEntropy(baskets, c, 0); // readouts omit the tiny λ penalty
  const acc = Math.round(accuracy(baskets, c) * 100);
  const { angleDeg, length } = weightPolar(c);
  const worst = costliestBasket(baskets, c);
  const lossText = `mean surprise ${loss.toFixed(2)} nats`;
  const accText = `${acc}% right  ·  length ${length.toFixed(2)}`;
  const arrowText = `angle ${Math.round(angleDeg)}°`;
  const worstText = showRings ? `costliest basket ${worst.nats.toFixed(2)} nats` : "drag arrow tip to turn & lengthen";
  return {
    lossText,
    accText,
    arrowText,
    worstText,
    spoken: `Nest shelf: ${lossText}, ${accText}, ${arrowText}${showRings ? `, ${worstText}` : ""}`,
  };
}

/** Engraved lettering for the nest shelf panel and its buttons. */
export function drawShelfLabels(
  ctx: CanvasRenderingContext2D,
  baskets: readonly Vec2[],
  c: Classifier,
  showRings: boolean,
): void {
  const [, py0] = LAYOUT.shelfPlot;
  const rx = 1612;
  const { lossText, accText, arrowText, worstText } = shelfReadout(baskets, c, showRings);

  engraveText(ctx, "THE NEST SHELF", rx, py0 + 24, { font: FONTS.roman, size: 15, track: 0.14 });
  engraveText(ctx, lossText, rx, py0 + 66, { font: FONTS.roman, size: 16, weight: 600, track: 0.04 });
  engraveText(ctx, accText, rx, py0 + 96, { font: FONTS.roman, size: 14, track: 0.04 });
  engraveText(ctx, arrowText, rx, py0 + 122, { font: FONTS.roman, size: 13, italic: true });
  writeScript(ctx, worstText, rx, py0 + 162, { size: 20 });

  const [s0, sy0, s1, sy1] = LAYOUT.btnLogisticStep;
  engraveText(ctx, "Step downhill", (s0 + s1) / 2, (sy0 + sy1) / 2 + 5, {
    font: FONTS.roman,
    size: 14,
    weight: 600,
    track: 0.05,
  });
  const [b0, by0, b1, by1] = LAYOUT.btnBestFit;
  engraveText(ctx, "Best fit", (b0 + b1) / 2, (by0 + by1) / 2 + 5, {
    font: FONTS.roman,
    size: 14,
    weight: 600,
    track: 0.05,
  });
}
