/**
 * draw-furnace.ts — the casting furnace and raised ladle near (1540, 690).
 * When a merge fires, the two sorts travel to the crucible and return as one
 * wider ligature sort with a visible joined waist.
 */
import { B, engraveText, FONTS, writeScript } from "@/viz/plate/engine/index.js";
import type { MergeRule } from "./model";

export interface FurnaceSpec {
  cx: number;
  cy: number;
}

/**
 * Cut the static casting furnace body, hearth arch, chimney flue, crucible pot,
 * and raised ladle into `ink`. Cut once at mount.
 */
export function drawFurnace(ink: B.Ink, spec: FurnaceSpec): void {
  const { cx, cy } = spec;
  ink.group("furnace-body");

  // Masonry base plinth
  const plinth: [number, number][] = [
    [cx - 120, cy + 120],
    [cx + 120, cy + 120],
    [cx + 132, cy + 146],
    [cx - 132, cy + 146],
  ];
  B.outline(ink, plinth, { w: 2.3, light: [-0.6, -0.7], seed: 51 });
  B.hatch(ink, [plinth], { angle: 0, spacing: 5, tone: () => 0.45, thr: 0.1, wMax: 1.0, seed: 52 });

  // Tapered cylindrical furnace body
  const body: [number, number][] = [
    [cx - 98, cy + 120],
    [cx - 86, cy - 38],
    [cx + 86, cy - 38],
    [cx + 98, cy + 120],
  ];
  const bodyTone = B.cylTone(cx, -0.72, 96);
  B.outline(ink, body, { w: 2.5, light: [-0.6, -0.7], seed: 53 });
  B.hatch(ink, [body], { angle: -0.55, spacing: 5.2, tone: bodyTone, thr: 0.12, wMax: 1.45, seed: 54 });
  B.hatch(ink, [body], { angle: 0.65, spacing: 6.4, tone: bodyTone, thr: 0.56, wMax: 1.1, seed: 55 });

  // Iron binding bands around the furnace barrel
  for (const by of [cy + 8, cy + 72]) {
    B.stroke(ink, [[cx - 91, by], [cx + 91, by]], 2.2);
    B.stroke(ink, [[cx - 91, by + 6], [cx + 91, by + 6]], 1.0);
  }

  // Arched fire-box opening
  const arch: [number, number][] = [];
  arch.push([cx - 34, cy + 120]);
  arch.push([cx - 34, cy + 72]);
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;
    arch.push([cx + Math.cos(a) * 34, cy + 72 + Math.sin(a) * 34]);
  }
  arch.push([cx + 34, cy + 120]);
  B.outline(ink, arch, { w: 2.1, light: [-0.6, -0.7], seed: 56 });
  // Deep cross-hatching inside the hearth mouth
  B.hatch(ink, [arch], { angle: -0.7, spacing: 4.2, tone: () => 0.85, thr: 0.1, wMax: 1.35, seed: 57 });
  B.hatch(ink, [arch], { angle: 0.7, spacing: 4.6, tone: () => 0.75, thr: 0.1, wMax: 1.1, seed: 58 });

  // Crucible collar & chimney flue rising from the crown
  const collar: [number, number][] = [
    [cx - 94, cy - 38],
    [cx + 94, cy - 38],
    [cx + 88, cy - 58],
    [cx - 88, cy - 58],
  ];
  B.outline(ink, collar, { w: 2.2, light: [-0.6, -0.7], seed: 59 });

  // Chimney flue offset to the right
  const flue: [number, number][] = [
    [cx + 22, cy - 58],
    [cx + 66, cy - 58],
    [cx + 58, cy - 165],
    [cx + 30, cy - 165],
  ];
  B.outline(ink, flue, { w: 2.0, light: [-0.6, -0.7], seed: 60 });
  B.hatch(ink, [flue], { angle: -0.5, spacing: 5.5, tone: B.cylTone(cx + 44, -0.7, 22), thr: 0.15, wMax: 1.1, seed: 61 });
  // Chimney rim cap
  B.outline(
    ink,
    [
      [cx + 24, cy - 165],
      [cx + 64, cy - 165],
      [cx + 64, cy - 175],
      [cx + 24, cy - 175],
    ],
    { w: 1.8, seed: 62 },
  );

  // Crucible pot sitting in the mouth on the left crown
  const crucible: [number, number][] = [
    [cx - 64, cy - 58],
    [cx - 72, cy - 104],
    [cx - 4, cy - 104],
    [cx - 12, cy - 58],
  ];
  B.outline(ink, crucible, { w: 2.1, light: [-0.6, -0.7], seed: 63 });
  B.hatch(ink, [crucible], { angle: -0.6, spacing: 5, tone: B.cylTone(cx - 38, -0.65, 34), thr: 0.12, wMax: 1.2, seed: 64 });

  // Raised casting ladle poised above the crucible
  ink.group("furnace-ladle");
  const bowl: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    bowl.push([cx - 38 + Math.cos(a) * 26, cy - 134 + Math.sin(a) * 18]);
  }
  B.outline(ink, bowl, { w: 2.0, light: [-0.6, -0.7], seed: 65 });
  // Long iron ladle handle angling up-right
  B.stroke(ink, [[cx - 12, cy - 134], [cx + 88, cy - 178]], 2.4);
  B.stroke(ink, [[cx + 76, cy - 173], [cx + 114, cy - 190]], 4.0); // wooden grip

  // Subtle dashed casting paths linking the galley above down to the ladle and back
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9;
    const t1 = t0 + 0.055;
    const pt = (u: number): [number, number] => [
      cx - 140 + u * 86,
      cy - 300 + u * 155 + Math.sin(u * Math.PI) * -18,
    ];
    B.stroke(ink, [pt(t0), pt(t1)], 1.0);
  }
}

/**
 * Engrave the furnace title and the most recently cast merge rule above/below
 * the furnace plinth.
 */
export function drawFurnaceLabel(
  ctx: CanvasRenderingContext2D,
  spec: FurnaceSpec,
  lastMerge: MergeRule | null,
  mergesCast: number,
): void {
  const { cx, cy } = spec;
  engraveText(ctx, "CASTING FURNACE", cx, cy + 174, {
    font: FONTS.roman,
    size: 16,
    weight: 600,
    track: 0.14,
    align: "center",
  });
  if (lastMerge) {
    const desc = `Cast ${mergesCast}: '${lastMerge.pair[0]}' + '${lastMerge.pair[1]}' → '${lastMerge.merged}' (${lastMerge.count}×)`;
    engraveText(ctx, desc, cx, cy + 198, {
      font: FONTS.roman,
      size: 15,
      weight: 500,
      track: 0.04,
      align: "center",
    });
  } else {
    writeScript(ctx, "ready for the first pair", cx, cy + 200, {
      size: 18,
      align: "center",
    });
  }
}
