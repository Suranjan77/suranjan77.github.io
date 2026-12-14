import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { AB, BA, mv3, type Mat3, type OrderId, type Vec3 } from "./model";

export const ORDER_BOX = {
  x0: 1330,
  y0: 620,
  x1: 1620,
  y1: 720,
  abX: 1405,
  baX: 1545,
  cy: 670,
} as const;

export const CRADLES = {
  x0: 1330,
  y0: 390,
  x1: 1780,
  y1: 595,
  leftCx: 1440,
  rightCx: 1670,
  cy: 505,
  scale: 42,
} as const;

const CUBE_CORNERS: readonly Vec3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];

const CUBE_EDGES: readonly [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const rectPoly = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export function projectMiniSolid(
  m: Mat3,
  cx: number,
  cy: number,
  scale: number = CRADLES.scale,
): [number, number][] {
  return CUBE_CORNERS.map((c) => {
    const p = mv3(m, c);
    const x = p[0] - 0.5;
    const y = p[1] - 0.5;
    const z = p[2] - 0.5;
    return [cx + (x - z * 0.6) * scale, cy - (y - z * 0.32) * scale];
  });
}

function drawCradleSolid(
  ink: B.Ink,
  m: Mat3,
  cx: number,
  cy: number,
  highlighted: boolean,
  seedBase: number,
): void {
  // Shallow dish cradle beneath the solid
  const dishOuter = B.ellipsePts(cx + 12, cy + 36, 76, 18, 0, 40);
  const dishInner = B.ellipsePts(cx + 12, cy + 34, 62, 13, 0, 32);
  B.outline(ink, dishOuter, { w: highlighted ? 1.8 : 1.2, seed: seedBase });
  B.outline(ink, dishInner, { w: 0.9, seed: seedBase + 1 });

  const pts = projectMiniSolid(m, cx, cy);
  const edgeW = highlighted ? 1.6 : 1.05;
  for (let i = 0; i < CUBE_EDGES.length; i++) {
    const [a, b] = CUBE_EDGES[i];
    B.stroke(ink, [pts[a], pts[b]], edgeW, { taper: 2, seed: seedBase + 10 + i });
  }

  // Parallel hachure strokes across the front face (corners 0, 1, 3, 2) when active
  if (highlighted) {
    const frontFace = [pts[0], pts[1], pts[3], pts[2]];
    B.hatch(ink, [frontFace], {
      angle: -0.55,
      spacing: 7,
      tone: () => 0.55,
      thr: 0.1,
      wMax: 1.0,
      seed: seedBase + 30,
    });
  }
}

export function drawOrderPlate(ink: B.Ink, activeOrder: OrderId, step: number): void {
  const { x0, y0, x1, y1, abX, baX, cy } = ORDER_BOX;
  const hingeX = (x0 + x1) / 2;
  const onOrderStep = step === 4;

  ink.group("order-plate");
  // Hinged brass toggle outer frame
  B.outline(ink, rectPoly(x0, y0, x1, y1), { w: onOrderStep ? 2.0 : 1.4, seed: 101 });

  // Central hinge knuckle at x = 1475
  B.stroke(ink, [[hingeX, y0 + 4], [hingeX, y1 - 4]], 1.4, { taper: 2, seed: 102 });
  B.outline(ink, rectPoly(hingeX - 4, y0 + 14, hingeX + 4, y0 + 34), { w: 1.1, seed: 103 });
  B.outline(ink, rectPoly(hingeX - 4, y1 - 34, hingeX + 4, y1 - 14), { w: 1.1, seed: 104 });

  // Two leaf recesses centred on (1405, 670) and (1545, 670)
  const abLeaf = rectPoly(abX - 58, cy - 36, abX + 58, cy + 36);
  const baLeaf = rectPoly(baX - 58, cy - 36, baX + 58, cy + 36);
  const abActive = activeOrder === "AB";
  const baActive = activeOrder === "BA";

  B.outline(ink, abLeaf, { w: abActive ? (onOrderStep ? 2.2 : 1.6) : 1.0, seed: 105 });
  B.outline(ink, baLeaf, { w: baActive ? (onOrderStep ? 2.2 : 1.6) : 1.0, seed: 106 });

  if (abActive) {
    B.outline(ink, rectPoly(abX - 53, cy - 31, abX + 53, cy + 31), { w: onOrderStep ? 1.2 : 0.8, seed: 107 });
  } else {
    B.outline(ink, rectPoly(baX - 53, cy - 31, baX + 53, cy + 31), { w: onOrderStep ? 1.2 : 0.8, seed: 108 });
  }

  // Two small opposing burin arrows across the hinge (replaces missing ⇄ glyph)
  B.stroke(ink, [[hingeX - 9, cy - 5], [hingeX + 9, cy - 5]], 1.2, { taper: 1, seed: 109 });
  B.stroke(ink, [[hingeX + 4, cy - 9], [hingeX + 9, cy - 5], [hingeX + 4, cy - 1]], 1.1, { taper: 1, seed: 110 });
  B.stroke(ink, [[hingeX + 9, cy + 5], [hingeX - 9, cy + 5]], 1.2, { taper: 1, seed: 111 });
  B.stroke(ink, [[hingeX - 4, cy + 1], [hingeX - 9, cy + 5], [hingeX - 4, cy + 9]], 1.1, { taper: 1, seed: 112 });

  // Two landing cradles above the toggle
  drawCradleSolid(ink, AB, CRADLES.leftCx, CRADLES.cy, abActive && onOrderStep, 120);
  drawCradleSolid(ink, BA, CRADLES.rightCx, CRADLES.cy, baActive && onOrderStep, 160);
}

export function drawOrderPlateText(
  ctx: CanvasRenderingContext2D,
  activeOrder: OrderId,
  step: number,
): void {
  const onOrderStep = step === 4;
  const abBold = onOrderStep && activeOrder === "AB";
  const baBold = onOrderStep && activeOrder === "BA";

  engraveText(ctx, "A·B", ORDER_BOX.abX, 676, {
    font: FONTS.roman,
    size: 20,
    weight: abBold ? 700 : 500,
    track: 0.06,
    align: "center",
  });
  engraveText(ctx, "B·A", ORDER_BOX.baX, 676, {
    font: FONTS.roman,
    size: 20,
    weight: baBold ? 700 : 500,
    track: 0.06,
    align: "center",
  });

  engraveText(ctx, "turn, then shear", CRADLES.leftCx, 582, {
    font: FONTS.roman,
    italic: true,
    size: 15,
    weight: abBold ? 700 : 400,
    align: "center",
  });
  engraveText(ctx, "shear, then turn", CRADLES.rightCx, 582, {
    font: FONTS.roman,
    italic: true,
    size: 15,
    weight: baBold ? 700 : 400,
    align: "center",
  });
}
