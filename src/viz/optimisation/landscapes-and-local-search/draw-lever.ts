import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";

export const LEVER_BOX = [180, 935, 600, 1005] as const;
export const LEVER_PIVOT: readonly [number, number] = [380, 995];
export const NOTCH_HILL: readonly [number, number] = [270, 970];
export const NOTCH_RANDOM: readonly [number, number] = [490, 970];

export function leverTip(mode: "hill" | "random"): readonly [number, number] {
  return mode === "hill" ? NOTCH_HILL : NOTCH_RANDOM;
}

export function drawModeLever(ink: B.Ink, mode: "hill" | "random"): void {
  const [x0, y0, x1, y1] = LEVER_BOX;

  // Housing outline
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.4, vary: 0.15, grain: 0.04, step: 4 },
  );

  // Two circular notch sockets
  B.outline(ink, B.ellipsePts(NOTCH_HILL[0], NOTCH_HILL[1], 10, 10, 0, 20), {
    w: 1.2,
    vary: 0.2,
    step: 2,
  });
  B.outline(ink, B.ellipsePts(NOTCH_RANDOM[0], NOTCH_RANDOM[1], 10, 10, 0, 20), {
    w: 1.2,
    vary: 0.2,
    step: 2,
  });

  // Pivot pin
  B.outline(ink, B.ellipsePts(LEVER_PIVOT[0], LEVER_PIVOT[1], 6, 6, 0, 16), {
    w: 1.3,
    vary: 0.2,
    step: 2,
  });

  // Lever arm and handle knob at active tip
  const tip = leverTip(mode);
  B.stroke(
    ink,
    [
      [LEVER_PIVOT[0], LEVER_PIVOT[1]],
      [tip[0], tip[1]],
    ],
    2.2,
    { taper: 2, swell: false },
  );
  B.outline(ink, B.ellipsePts(tip[0], tip[1], 6, 6, 0, 16), {
    w: 1.8,
    vary: 0.2,
    step: 2,
  });
}

export function drawModeLeverText(
  ctx: CanvasRenderingContext2D,
  mode: "hill" | "random",
): void {
  engraveText(ctx, "Feeling walk", NOTCH_HILL[0], LEVER_BOX[1] + 20, {
    font: FONTS.roman,
    size: 14,
    weight: mode === "hill" ? 600 : 400,
    track: 0.05,
  });
  engraveText(ctx, "Blind walk", NOTCH_RANDOM[0], LEVER_BOX[1] + 20, {
    font: FONTS.roman,
    size: 14,
    weight: mode === "random" ? 600 : 400,
    track: 0.05,
  });
}
