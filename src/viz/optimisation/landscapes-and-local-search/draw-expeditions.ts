import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import type { SearchRun } from "./model";
import { SURVEY_BOX, toSurveyX, toSurveyY } from "./draw-survey";

export const EXPEDITIONS_RAIL = { x0: 1450, x1: 1770, y: 690 } as const;
export const MARCH_RAIL = { x0: 1450, x1: 1770, y: 810 } as const;

export function detentX(restarts: number): number {
  const clamped = Math.max(1, Math.min(8, restarts));
  return EXPEDITIONS_RAIL.x0 + ((clamped - 1) / 7) * (EXPEDITIONS_RAIL.x1 - EXPEDITIONS_RAIL.x0);
}

export function marchHandleX(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  return MARCH_RAIL.x0 + p * (MARCH_RAIL.x1 - MARCH_RAIL.x0);
}

export function drawExpeditions(
  ink: B.Ink,
  run: SearchRun,
  restarts: number,
  progress: number,
): void {
  // Two cross strokes per expedition bivouac start
  for (const path of run.paths) {
    if (path.length === 0) continue;
    const wx = toSurveyX(path[0][0]);
    const wy = toSurveyY(path[0][1]);
    B.stroke(
      ink,
      [
        [wx - 7, wy - 7],
        [wx + 7, wy + 7],
      ],
      1.3,
      { taper: 1, swell: false },
    );
    B.stroke(
      ink,
      [
        [wx - 7, wy + 7],
        [wx + 7, wy - 7],
      ],
      1.3,
      { taper: 1, swell: false },
    );
  }

  // Expeditions rail (1..8 detents)
  B.stroke(
    ink,
    [
      [EXPEDITIONS_RAIL.x0, EXPEDITIONS_RAIL.y],
      [EXPEDITIONS_RAIL.x1, EXPEDITIONS_RAIL.y],
    ],
    1.6,
    { taper: 2, swell: false },
  );
  for (let n = 1; n <= 8; n++) {
    const x = detentX(n);
    B.stroke(
      ink,
      [
        [x, EXPEDITIONS_RAIL.y - 8],
        [x, EXPEDITIONS_RAIL.y + 8],
      ],
      1.0,
      { taper: 1, swell: false },
    );
  }
  const ex = detentX(restarts);
  B.outline(ink, B.ellipsePts(ex, EXPEDITIONS_RAIL.y, 11, 11, 0, 24), {
    w: 1.8,
    vary: 0.25,
    step: 2,
  });

  // Send-expedition rail (0..1)
  B.stroke(
    ink,
    [
      [MARCH_RAIL.x0, MARCH_RAIL.y],
      [MARCH_RAIL.x1, MARCH_RAIL.y],
    ],
    1.6,
    { taper: 2, swell: false },
  );
  for (const x of [MARCH_RAIL.x0, MARCH_RAIL.x1]) {
    B.stroke(
      ink,
      [
        [x, MARCH_RAIL.y - 8],
        [x, MARCH_RAIL.y + 8],
      ],
      1.1,
      { taper: 1, swell: false },
    );
  }
  const mx = marchHandleX(progress);
  B.outline(ink, B.ellipsePts(mx, MARCH_RAIL.y, 11, 11, 0, 24), {
    w: 1.8,
    vary: 0.25,
    step: 2,
  });
}

export function drawExpeditionLabels(
  ctx: CanvasRenderingContext2D,
  run: SearchRun,
  restarts: number,
  progress: number,
): void {
  const [bx0, by0, bx1, by1] = SURVEY_BOX;

  run.paths.forEach((path, idx) => {
    if (path.length === 0) return;
    const wx = Math.max(bx0 + 18, Math.min(bx1 - 18, toSurveyX(path[0][0]) + 14));
    const wy = Math.max(by0 + 22, Math.min(by1 - 12, toSurveyY(path[0][1]) - 8));
    engraveText(ctx, String(idx + 1), wx, wy, {
      font: FONTS.roman,
      size: 16,
      weight: 600,
    });
  });

  const midX = (EXPEDITIONS_RAIL.x0 + EXPEDITIONS_RAIL.x1) / 2;
  engraveText(ctx, `Expeditions: ${restarts}`, midX, EXPEDITIONS_RAIL.y - 26, {
    font: FONTS.roman,
    size: 18,
    weight: 600,
    track: 0.06,
  });
  engraveText(ctx, "1", EXPEDITIONS_RAIL.x0, EXPEDITIONS_RAIL.y + 28, {
    font: FONTS.roman,
    size: 15,
    weight: 500,
  });
  engraveText(ctx, "8", EXPEDITIONS_RAIL.x1, EXPEDITIONS_RAIL.y + 28, {
    font: FONTS.roman,
    size: 15,
    weight: 500,
  });

  const marchLabel = progress < 0.05 ? "Send climbers" : progress >= 0.95 ? "Climbers sent" : "Marching";
  engraveText(ctx, marchLabel, midX, MARCH_RAIL.y - 26, {
    font: FONTS.roman,
    size: 18,
    weight: 600,
    track: 0.06,
  });
  engraveText(ctx, "Oil full", MARCH_RAIL.x0, MARCH_RAIL.y + 28, {
    font: FONTS.roman,
    size: 14,
    weight: 500,
    align: "left",
  });
  engraveText(ctx, "Spent", MARCH_RAIL.x1, MARCH_RAIL.y + 28, {
    font: FONTS.roman,
    size: 14,
    weight: 500,
    align: "right",
  });
}
