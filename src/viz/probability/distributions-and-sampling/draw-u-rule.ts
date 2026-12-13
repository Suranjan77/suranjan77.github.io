// draw-u-rule.ts — vertical u-rule from (215, 150) to (215, 760) with 0.1 notches and
// evenly spaced supply grains. Pure: strokes into a B.Ink, no DOM, no canvas.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";

export const RULE = {
  x: 215,
  yTop: 150,
  yBot: 760,
  majorTick: 12,
  minorTick: 8,
  supplyGrains: 50,
  grainR: 2.0,
} as const;

/** Maps u in [0, 1] to vertical world coordinate (0 at bottom 760, 1 at top 150). */
export const yForU = (u: number): number => RULE.yBot - u * (RULE.yBot - RULE.yTop);

/** Remaining evenly spaced supply grains on the rule as n climbs 0 → PILE_N. */
export const supplyCount = (n: number): number =>
  Math.max(0, Math.min(RULE.supplyGrains, Math.round(RULE.supplyGrains * (1 - n / PILE_N))));

/** Cuts the staff (1), 11 notches at 0.0..1.0 (11), and supplyCount(n) evenly spaced grain dots. */
export function drawURule(ink: B.Ink, n: number): void {
  B.stroke(ink, [[RULE.x, RULE.yTop], [RULE.x, RULE.yBot]], 1.6, { taper: 4 });
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const y = yForU(u);
    const len = i === 0 || i === 5 || i === 10 ? RULE.majorTick : RULE.minorTick;
    B.stroke(ink, [[RULE.x - len, y], [RULE.x, y]], 1.1, { taper: 2 });
  }
  const count = supplyCount(n);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / RULE.supplyGrains;
    ink.dot(RULE.x + 8, yForU(u), RULE.grainR);
  }
}

/** Engraves the 0, 1 and u labels beside the rule. */
export function labelURule(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "1", RULE.x - 29, RULE.yTop + 4, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "0", RULE.x - 29, RULE.yBot + 4, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "u", RULE.x, RULE.yTop - 20, { font: FONTS.roman, size: 20, italic: true });
}
