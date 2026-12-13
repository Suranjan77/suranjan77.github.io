// draw-level.ts — lower-left Y-level on a tripod and falling error column.
// Pure: maths in, strokes into B.Ink; no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import { gradeError, sightGrade, type RoadProfile } from "./model";
import { SURVEY_PLOT, type Pt2, type Rect } from "./sheet";

/** Maximum grade error represented at full column height. */
export const ERROR_CAP = 2.0;

export interface LevelCut {
  readonly rect: Rect;
  /** Screen-space tilt angle of the Y-level telescope (parallel to the sight line). */
  readonly tiltRad: number;
  readonly pivot: Pt2;
  readonly barrelEnds: [Pt2, Pt2];
  readonly vaneEnds: [Pt2, Pt2];
  readonly columnRect: Rect;
  readonly errorVal: number | null;
  readonly fillPoly: Pt2[] | null;
  readonly errorText: string;
  readonly errorLabelAt: Pt2;
  readonly titleAt: Pt2;
}

export function levelCut(profile: RoadProfile, x: number, h: number, rect: Rect): LevelCut {
  const [x0, y0, x1, y1] = rect;
  const g = sightGrade(profile, x, h);
  // Match the sight line's exact screen slope: dy_screen / dx_screen = -g * yScale / xScale.
  const screenSlope = (-g * SURVEY_PLOT.yScale) / SURVEY_PLOT.xScale;
  const tiltRad = Math.atan(screenSlope);

  const pivot: Pt2 = [x0 + 112, y0 + 78];
  const halfLen = 78;
  const dx = Math.cos(tiltRad) * halfLen;
  const dy = Math.sin(tiltRad) * halfLen;
  const barrelEnds: [Pt2, Pt2] = [
    [pivot[0] - dx, pivot[1] - dy],
    [pivot[0] + dx, pivot[1] + dy],
  ];

  // Vane thread slightly above and strictly parallel to the telescope & sight line.
  const nx = -Math.sin(tiltRad) * 16;
  const ny = Math.cos(tiltRad) * 16;
  const vaneEnds: [Pt2, Pt2] = [
    [barrelEnds[0][0] - nx, barrelEnds[0][1] - ny],
    [barrelEnds[1][0] - nx, barrelEnds[1][1] - ny],
  ];

  // Falling error column on the right side of the level box.
  const colX0 = x1 - 92;
  const colX1 = x1 - 54;
  const colY0 = y0 + 36;
  const colY1 = y1 - 38;
  const columnRect: Rect = [colX0, colY0, colX1, colY1];

  const errorVal = gradeError(profile, x, h);
  let fillPoly: Pt2[] | null = null;
  if (errorVal !== null) {
    const frac = Math.max(0, Math.min(1, errorVal / ERROR_CAP));
    const fillH = Math.max(frac > 0 ? 2 : 0, frac * (colY1 - colY0));
    const topY = colY1 - fillH;
    fillPoly = [
      [colX0 + 2, topY],
      [colX1 - 2, topY],
      [colX1 - 2, colY1],
      [colX0 + 2, colY1],
    ];
  }

  const errorText = errorVal === null ? "—" : errorVal.toFixed(3);
  const errorLabelAt: Pt2 = [(colX0 + colX1) / 2, colY1 + 22];
  const titleAt: Pt2 = [pivot[0], y1 - 14];

  return {
    rect,
    tiltRad,
    pivot,
    barrelEnds,
    vaneEnds,
    columnRect,
    errorVal,
    fillPoly,
    errorText,
    errorLabelAt,
    titleAt,
  };
}

export function drawLevel(ink: B.Ink, cut: LevelCut): void {
  const [px, py] = cut.pivot;
  const [, , , y1] = cut.rect;
  const footY = y1 - 36;

  // Tripod head and three splayed legs.
  const headPoly: Pt2[] = [
    [px - 22, py + 18],
    [px + 22, py + 18],
    [px + 18, py + 28],
    [px - 18, py + 28],
  ];
  B.outline(ink, headPoly, { closed: true, w: 1.5, run: 0 });
  B.stroke(ink, [[px - 14, py + 28], [px - 68, footY]], 1.9);
  B.stroke(ink, [[px, py + 28], [px, footY + 4]], 1.5);
  B.stroke(ink, [[px + 14, py + 28], [px + 68, footY]], 1.9);
  // Tripod cross-brace.
  ink.add([[px - 36, py + 84], [px + 36, py + 84]], 0.9);

  // Brass levelling pillar and Y-cradles supporting the telescope.
  ink.add([[px, py + 2], [px, py + 18]], 2.2);
  ink.add([[px - 34, py + 16], [px + 34, py + 16]], 1.3);

  // Telescope barrel: two parallel edges + objective & eyepiece collars.
  const [b0, b1] = cut.barrelEnds;
  const nx = -Math.sin(cut.tiltRad) * 6.5;
  const ny = Math.cos(cut.tiltRad) * 6.5;
  const barrel: Pt2[] = [
    [b0[0] - nx, b0[1] - ny],
    [b1[0] - nx, b1[1] - ny],
    [b1[0] + nx, b1[1] + ny],
    [b0[0] + nx, b0[1] + ny],
  ];
  B.outline(ink, barrel, { closed: true, w: 1.5, run: 0 });
  // Eyepiece cap (left) and objective collar (right).
  ink.add(
    [
      [b0[0] - nx * 1.4, b0[1] - ny * 1.4],
      [b0[0] + nx * 1.4, b0[1] + ny * 1.4],
    ],
    2.2,
  );
  ink.add(
    [
      [b1[0] - nx * 1.3, b1[1] - ny * 1.3],
      [b1[0] + nx * 1.3, b1[1] + ny * 1.3],
    ],
    2.0,
  );

  // Vane sights and sighting thread parallel to the sight line.
  ink.add([b0, cut.vaneEnds[0]], 0.95);
  ink.add([b1, cut.vaneEnds[1]], 0.95);
  B.stroke(ink, cut.vaneEnds, 1.0, { swell: false });

  // Error column frame, ticks, and hatched bar.
  const [cx0, cy0, cx1, cy1] = cut.columnRect;
  const colBox: Pt2[] = [
    [cx0, cy0],
    [cx1, cy0],
    [cx1, cy1],
    [cx0, cy1],
  ];
  B.outline(ink, colBox, { closed: true, w: 1.25, run: 0 });

  // Scale ticks at 0, 0.5, 1.0, 1.5, 2.0.
  for (let i = 0; i <= 4; i++) {
    const ty = cy1 - ((cy1 - cy0) * i) / 4;
    ink.add([[cx1, ty], [cx1 + (i % 2 === 0 ? 7 : 4), ty]], 0.85);
  }

  if (cut.fillPoly) {
    B.outline(ink, cut.fillPoly, { closed: true, w: 1.1, run: 0 });
    B.hatch(ink, [cut.fillPoly], {
      angle: -0.78,
      spacing: 6,
      tone: () => 0.62,
      thr: 0.1,
      wMax: 1.1,
      seed: 71,
    });
  }
}
