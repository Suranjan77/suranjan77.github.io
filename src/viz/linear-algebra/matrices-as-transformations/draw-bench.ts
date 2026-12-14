import { B } from "@/viz/plate/engine/index.js";
import { MAX_TURN_DEG } from "./model";

export const BENCH = {
  x0: 200,
  y0: 640,
  x1: 1180,
  y1: 915,
  headX: 640,
  headY: 560,
  railR: 330,
  topThick: 48,
  legW: 76,
} as const;

const rectPoly = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export function railHandlePoint(turnDeg: number): [number, number] {
  const clamped = Math.max(-MAX_TURN_DEG, Math.min(MAX_TURN_DEG, turnDeg));
  const rad = (clamped * Math.PI) / 180;
  return [BENCH.headX + BENCH.railR * Math.sin(rad), BENCH.headY + BENCH.railR * Math.cos(rad)];
}

export function drawBenchBase(ink: B.Ink): void {
  const { x0, y0, x1, y1, headX, headY, railR, topThick, legW } = BENCH;
  const topY1 = y0 + topThick;
  const leftLegX0 = x0 + 44;
  const leftLegX1 = leftLegX0 + legW;
  const rightLegX1 = x1 - 44;
  const rightLegX0 = rightLegX1 - legW;
  const stretchY0 = 840;
  const stretchY1 = 870;

  // Heavy timber top slab + mortised legs + stretcher bar
  const topSlab = rectPoly(x0, y0, x1, topY1);
  const leftLeg = rectPoly(leftLegX0, topY1, leftLegX1, y1);
  const rightLeg = rectPoly(rightLegX0, topY1, rightLegX1, y1);
  const stretcher = rectPoly(leftLegX1, stretchY0, rightLegX0, stretchY1);

  ink.group("bench-wood");
  B.outline(ink, topSlab, { w: 2.2, seed: 11 });
  B.outline(ink, leftLeg, { w: 2.0, seed: 12 });
  B.outline(ink, rightLeg, { w: 2.0, seed: 13 });
  B.outline(ink, stretcher, { w: 1.7, seed: 14 });

  // Horizontal timber-grain hatching on the top apron and legs
  B.hatch(ink, [topSlab], {
    angle: 0.02,
    spacing: 9,
    tone: (_x: number, y: number) => 0.25 + 0.45 * ((y - y0) / topThick),
    thr: 0.2,
    wMax: 1.1,
    seed: 21,
  });
  B.hatch(ink, [leftLeg], {
    angle: Math.PI / 2 - 0.03,
    spacing: 11,
    tone: (x: number) => 0.3 + 0.35 * ((x - leftLegX0) / legW),
    thr: 0.2,
    wMax: 1.0,
    seed: 22,
  });
  B.hatch(ink, [rightLeg], {
    angle: Math.PI / 2 + 0.03,
    spacing: 11,
    tone: (x: number) => 0.3 + 0.35 * ((x - rightLegX0) / legW),
    thr: 0.2,
    wMax: 1.0,
    seed: 23,
  });

  // Swan-neck pedestal collar centred at (640, 640)
  const collarTop = B.ellipsePts(headX, y0, 96, 20, 0, 48);
  const collarBase = rectPoly(headX - 64, y0 - 46, headX + 64, y0);
  B.outline(ink, collarTop, { w: 1.8, seed: 24 });
  B.outline(ink, collarBase, { w: 1.6, seed: 25 });

  // Engraved brass turn-rail arc from -50° to +50° with ticks every 10°
  const innerArc: [number, number][] = [];
  const outerArc: [number, number][] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const deg = -MAX_TURN_DEG + (i / steps) * (2 * MAX_TURN_DEG);
    const rad = (deg * Math.PI) / 180;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    innerArc.push([headX + (railR - 8) * s, headY + (railR - 8) * c]);
    outerArc.push([headX + (railR + 8) * s, headY + (railR + 8) * c]);
  }
  B.stroke(ink, innerArc, 1.5, { taper: 4, seed: 31 });
  B.stroke(ink, outerArc, 1.8, { taper: 4, seed: 32 });

  for (let deg = -MAX_TURN_DEG; deg <= MAX_TURN_DEG; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const len = deg === 0 ? 14 : 9;
    B.stroke(
      ink,
      [
        [headX + (railR - len) * s, headY + (railR - len) * c],
        [headX + (railR + len) * s, headY + (railR + len) * c],
      ],
      deg === 0 ? 1.8 : 1.1,
      { taper: 2, seed: 40 + deg },
    );
  }
}

export function drawTurnHead(ink: B.Ink, turnDeg: number): void {
  const { headX, headY, y0 } = BENCH;
  const clamped = Math.max(-MAX_TURN_DEG, Math.min(MAX_TURN_DEG, turnDeg));
  const rad = (clamped * Math.PI) / 180;
  const [hx, hy] = railHandlePoint(clamped);

  ink.group("turn-head");

  // Circular turning table rim around (640, 560)
  const rimOuter = B.ellipsePts(headX, headY, 140, 36, 0, 56);
  const rimInner = B.ellipsePts(headX, headY, 126, 30, 0, 48);
  B.outline(ink, rimOuter, { w: 2.0, seed: 51 });
  B.outline(ink, rimInner, { w: 1.1, seed: 52 });

  // Radial index notch rotated by turnDeg
  const notchX0 = headX + 104 * Math.sin(rad);
  const notchY0 = headY + 24 * Math.cos(rad);
  const notchX1 = headX + 140 * Math.sin(rad);
  const notchY1 = headY + 36 * Math.cos(rad);
  B.stroke(
    ink,
    [
      [notchX0, notchY0],
      [notchX1, notchY1],
    ],
    2.2,
    { taper: 2, seed: 53 },
  );

  // Brass tie-rod from pedestal collar (640, 640) to the handle on the rail
  B.stroke(
    ink,
    [
      [headX, y0],
      [hx, hy],
    ],
    1.8,
    { taper: 4, seed: 54 },
  );

  // Picture-native brass handle knob (double concentric ring + centre dot)
  B.outline(ink, B.ellipsePts(hx, hy, 18, 18, 0, 32), { w: 2.1, seed: 55 });
  B.outline(ink, B.ellipsePts(hx, hy, 11, 11, 0, 24), { w: 1.2, seed: 56 });
  B.outline(ink, B.ellipsePts(hx, hy, 3.5, 3.5, 0, 12), { w: 2.4, seed: 57 });
}
