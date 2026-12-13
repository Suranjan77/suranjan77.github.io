// draw-survey.ts — upper survey sheet: road profile, ground hachures, chainage ticks,
// two graduated sight staves, sight line, and exact dashed true-grade line.
// Pure: maths in, strokes into B.Ink; no canvas, no DOM, no clock.

import { B, borderInk } from "@/viz/plate/engine/index.js";
import {
  CORNER_X,
  X_MAX,
  X_MIN,
  chainageOf,
  sightGrade,
  sightLine,
  trueGrade,
  trueGradeLine,
  xOfChainage,
  type RoadProfile,
} from "./model";
import {
  SURVEY_PLOT,
  clipLineToRect,
  toSheet,
  xToSheet,
  yToSheet,
  type Pt2,
  type Rect,
} from "./sheet";

export const CHAINAGE_TICKS = [
  200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600,
] as const;

const ROAD_SAMPLES = 240;
const STAFF_HEIGHT = 76;

export interface SurveyCut {
  readonly rect: Rect;
  readonly nearFoot: Pt2;
  readonly farFoot: Pt2;
  readonly nearTop: Pt2;
  readonly farTop: Pt2;
  readonly sightSeg: [Pt2, Pt2] | null;
  readonly trueSeg: [Pt2, Pt2] | null;
  readonly trianglePoly: Pt2[] | null;
  readonly sightGradeVal: number;
  readonly trueGradeVal: number | null;
  readonly gradeLabelAt: Pt2;
  readonly gradeLabelText: string;
}

/** Build the road polyline in survey-sheet world coordinates across [X_MIN, X_MAX]. */
export function roadPolyline(profile: RoadProfile, samples = ROAD_SAMPLES): Pt2[] {
  const pts: Pt2[] = [];
  for (let i = 0; i <= samples; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / samples;
    pts.push(toSheet(x, profile.f(x)));
  }
  return pts;
}

/**
 * Draw the static survey sheet for a given road profile: border, hachured earth below
 * the road, heavy road line, datum rail, and 100-unit chainage ticks.
 */
export function drawSurveyGround(ink: B.Ink, profile: RoadProfile, rect: Rect): void {
  const [x0, , x1, y1] = rect;
  borderInk(ink, [...rect]);

  const road = roadPolyline(profile);
  const datumY = SURVEY_PLOT.datumY;

  // Closed ground polygon beneath the road down to the datum rail for hachuring.
  const groundPoly: Pt2[] = [
    ...road,
    [road[road.length - 1][0], datumY],
    [road[0][0], datumY],
  ];

  // Hatch the earth below the road: denser just under the road surface, opening toward datum.
  const roadYAt = (wx: number): number => {
    const x = (wx - SURVEY_PLOT.cx) / SURVEY_PLOT.xScale;
    return yToSheet(profile.f(x));
  };
  const groundTone = (wx: number, wy: number): number => {
    const depth = wy - roadYAt(wx);
    if (depth < 0) return 0;
    return Math.max(0.08, 0.72 * Math.exp(-depth / 85));
  };
  B.hatch(ink, [groundPoly], {
    angle: -0.92,
    spacing: 9,
    tone: groundTone,
    thr: 0.12,
    wMax: 1.15,
    seed: profile.id === "pass" ? 11 : 23,
  });
  // Secondary cross-hatch directly under the road lip for depth.
  const lipTone = (wx: number, wy: number): number => {
    const depth = wy - roadYAt(wx);
    if (depth < 0 || depth > 28) return 0;
    return 0.55 * (1 - depth / 28);
  };
  B.hatch(ink, [groundPoly], {
    angle: 0.55,
    spacing: 11,
    tone: lipTone,
    thr: 0.16,
    wMax: 0.85,
    seed: profile.id === "pass" ? 31 : 47,
  });

  // Heavy road profile line.
  B.stroke(ink, road, 2.4);

  // Subtle corner callout ticks at chainage 900 on the broken road.
  if (profile.corner !== undefined) {
    const cx = xToSheet(CORNER_X);
    const cy = yToSheet(profile.f(CORNER_X));
    ink.add([[cx, cy + 8], [cx, datumY]], 0.65);
  }

  // Datum rail and chainage ticks every 100 units.
  B.stroke(ink, [[x0 + 24, datumY], [x1 - 24, datumY]], 0.9, { swell: false });
  for (const ch of CHAINAGE_TICKS) {
    const tx = xToSheet(xOfChainage(ch));
    const major = ch % 300 === 0;
    ink.add([[tx, datumY - (major ? 7 : 4)], [tx, datumY + (major ? 6 : 4)]], major ? 1.1 : 0.75);
  }
  // Quiet frame footer line inside the sheet bottom.
  ink.add([[x0 + 24, y1 - 8], [x1 - 24, y1 - 8]], 0.45);
}

/** Format a slope neatly for the left-edge chalk reading. */
export function formatGrade(g: number): string {
  const clean = Math.abs(g) < 0.005 ? 0 : g;
  return `${clean >= 0 ? "+" : ""}${clean.toFixed(2)}`;
}

/** Compute dynamic geometry for the two staves, sight line, true-grade line, and rise/run wedge. */
export function surveySightCut(profile: RoadProfile, x: number, h: number, rect: Rect): SurveyCut {
  const xFar = x + h;
  const nearFoot = toSheet(x, profile.f(x));
  const farFoot = toSheet(xFar, profile.f(xFar));
  const nearTop: Pt2 = [nearFoot[0], nearFoot[1] - STAFF_HEIGHT];
  const farTop: Pt2 = [farFoot[0], farFoot[1] - STAFF_HEIGHT];

  const inner: Rect = [rect[0] + 10, rect[1] + 10, rect[2] - 10, SURVEY_PLOT.datumY - 4];

  const sLine = sightLine(profile, x, h, X_MIN - 0.5, X_MAX + 0.5);
  const sightSeg = clipLineToRect(
    toSheet(sLine[0][0], sLine[0][1]),
    toSheet(sLine[1][0], sLine[1][1]),
    inner,
  );

  const tLine = trueGradeLine(profile, x, X_MIN - 0.5, X_MAX + 0.5);
  const trueSeg = tLine
    ? clipLineToRect(toSheet(tLine[0][0], tLine[0][1]), toSheet(tLine[1][0], tLine[1][1]), inner)
    : null;

  const trianglePoly: Pt2[] | null =
    Math.abs(farFoot[0] - nearFoot[0]) >= 10
      ? [nearFoot, [farFoot[0], nearFoot[1]], farFoot]
      : null;

  const sightGradeVal = sightGrade(profile, x, h);
  const trueGradeVal = trueGrade(profile, x);

  // Anchor the left-edge grade label where the sight line meets the left side of the sheet.
  const leftAnchorY = sightSeg
    ? Math.max(rect[1] + 34, Math.min(SURVEY_PLOT.datumY - 26, sightSeg[0][1]))
    : nearFoot[1];
  const gradeLabelAt: Pt2 = [rect[0] + 22, leftAnchorY - 10];
  const gradeLabelText = `grade ${formatGrade(sightGradeVal)}`;

  return {
    rect,
    nearFoot,
    farFoot,
    nearTop,
    farTop,
    sightSeg,
    trueSeg,
    trianglePoly,
    sightGradeVal,
    trueGradeVal,
    gradeLabelAt,
    gradeLabelText,
  };
}

/** Draw one slim graduated surveyor's staff standing on `foot`. */
function drawStaff(ink: B.Ink, foot: Pt2, primary: boolean): void {
  const [fx, fy] = foot;
  const topY = fy - STAFF_HEIGHT;
  const halfW = primary ? 4.5 : 3.5;

  // Foot shoe resting on the road.
  B.stroke(ink, [[fx - 9, fy], [fx + 9, fy]], primary ? 2.0 : 1.5, { swell: false });
  ink.dot(fx, fy, primary ? 3.2 : 2.6);

  // Slim twin-edge graduated rod.
  const rod: Pt2[] = [
    [fx - halfW, fy],
    [fx - halfW, topY],
    [fx + halfW, topY],
    [fx + halfW, fy],
  ];
  B.outline(ink, rod, { closed: true, w: primary ? 1.4 : 1.1, run: 0 });

  // Horizontal graduations every 12 units up the rod.
  for (let dy = 12; dy < STAFF_HEIGHT - 8; dy += 12) {
    const y = fy - dy;
    const major = dy % 24 === 0;
    ink.add(
      [[fx - halfW, y], [fx + (major ? halfW : 0), y]],
      major ? 1.0 : 0.65,
    );
  }

  // Sighting target ring at the top of the rod.
  const r = primary ? 7 : 5.5;
  const ring: Pt2[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ring.push([fx + Math.cos(a) * r, topY - r + Math.sin(a) * r]);
  }
  B.outline(ink, ring, { closed: true, w: primary ? 1.5 : 1.15, run: 0 });
  ink.dot(fx, topY - r, primary ? 2.0 : 1.5);
}

/** Draw a fine dashed line segment into `ink`. */
function drawDashed(ink: B.Ink, p0: Pt2, p1: Pt2, dash = 11, gap = 8, w = 1.1): void {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ux = dx / len;
  const uy = dy / len;
  for (let d = 0; d < len; d += dash + gap) {
    const d1 = Math.min(len, d + dash);
    ink.add(
      [
        [p0[0] + ux * d, p0[1] + uy * d],
        [p0[0] + ux * d1, p0[1] + uy * d1],
      ],
      w,
    );
  }
}

/** Draw the dynamic survey overlay: rise/run legs, true-grade dashed line, sight line, and both staves. */
export function drawSurveyStaves(ink: B.Ink, cut: SurveyCut): void {
  // Exact true-grade line (dashed) — the analytical limit the sight line approaches.
  if (cut.trueSeg) {
    drawDashed(ink, cut.trueSeg[0], cut.trueSeg[1], 11, 8, 1.15);
  }

  // Rise-and-run legs of the sight triangle when staves are visibly separated.
  if (cut.trianglePoly) {
    const [a, b, c] = cut.trianglePoly;
    drawDashed(ink, a, b, 5, 5, 0.85);
    drawDashed(ink, b, c, 5, 5, 0.85);
  }

  // Sight line through both staves out to the sheet's edges.
  if (cut.sightSeg) {
    B.stroke(ink, cut.sightSeg, 1.85);
  }

  // Far staff behind, near staff bold in front.
  drawStaff(ink, cut.farFoot, false);
  drawStaff(ink, cut.nearFoot, true);
}

/** Screen-reader summary of chainages for the survey sheet. */
export function chainageLabel(x: number): number {
  return Math.round(chainageOf(x));
}
