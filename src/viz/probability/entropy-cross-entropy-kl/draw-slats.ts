// draw-slats.ts — the lesson's moment, in plaster and strings: three chalk slats on the
// right wall carry the live bit counts and the gap's wash fill; five small slates lean
// against the belief sacks, each reading its share's surprise. Pure: strokes into a B.Ink
// and plain strings — no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import { surprisal } from "./model";

export type Pt = [number, number];

/** The three boards inside the chalk column (1380,160)–(1840,560): 120 high each, 12 px
 *  gutters, 8 px margins top and bottom — the column fills its region exactly. */
export const SLAT_UNAVOIDABLE: readonly [number, number, number, number] = [1392, 168, 1828, 288];
export const SLAT_GAP: readonly [number, number, number, number] = [1392, 300, 1828, 420];
export const SLAT_PAID: readonly [number, number, number, number] = [1392, 432, 1828, 552];

/** The gap fill: 24 px per bit inside the middle slat, inset 6 px from its frame — capacity
 *  4.5 bits; above the cap the fill stands at the zone's brim and the number beside the
 *  slat carries the truth. A fill under 2 px draws nothing: the gap shutters, honestly. */
export const GAP_PX_PER_BIT = 24;
const GAP_INSET = 6;

/** The oxide colour of the gap's wash — the price of being wrong, in pigment. */
export const GAP_CLOTH = "#a8552e";

/** Bits, said plainly: whole numbers take their word ("1 bit", "2 bits"), the rest two
 *  decimals ("2.32 bits"). The floor keeps every value finite — no slate reads infinity. */
export function formatBits(v: number): string {
  const r = Math.round(v);
  if (Math.abs(v - r) < 0.005) return `${r} ${r === 1 ? "bit" : "bits"}`;
  return `${v.toFixed(2)} bits`;
}

/** What a slate leaning against a sack reads: its share's surprise, through the model's own
 *  log base 2 — picture and gates cannot take different logs. */
export const slateBits = (q: number): string => formatBits(surprisal([q])[0]);

/** One leaning slate: a 68 × 44 board whose top edge leans 8 px toward the sack it rests
 *  against; the base edge stays level on the plank, so its lettering stays upright. */
export function slateQuad(cx: number, baseY: number): Pt[] {
  return [[cx - 34, baseY], [cx + 34, baseY], [cx + 26, baseY - 44], [cx - 42, baseY - 44]];
}

/** The gap fill's rect: from the slat's floor up by the gap in bits, capped at the brim;
 *  null when the gap is shut (a fill under 2 px) — no wash item, no pigment. */
export function gapFill(rect: readonly [number, number, number, number], gap: number): Pt[] | null {
  const yBottom = rect[3] - GAP_INSET;
  const usable = rect[3] - rect[1] - 2 * GAP_INSET;
  const h = Math.min(gap * GAP_PX_PER_BIT, usable);
  if (h < 2) return null;
  return [[rect[0] + GAP_INSET, yBottom - h], [rect[2] - GAP_INSET, yBottom - h],
          [rect[2] - GAP_INSET, yBottom], [rect[0] + GAP_INSET, yBottom]];
}

/** The three plaster boards: hairline frames (run 0 — no pinch) and a sparse tooth. */
export function drawSlatFrames(ink: B.Ink): void {
  const slats = [SLAT_UNAVOIDABLE, SLAT_GAP, SLAT_PAID];
  for (let i = 0; i < slats.length; i++) {
    const s = slats[i];
    const pts: Pt[] = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]];
    B.outline(ink, pts, { w: 1.1, run: 0 });
    B.stipple(ink, [pts], { density: 0.004, r: 0.5, seed: 31 + i });
  }
}

/** The five leaning slates in the gallery: one board per belief sack at its column's right
 *  shoulder, bases level a hair below the sacks' body line (312). */
export function drawGallerySlates(ink: B.Ink, xs: readonly number[], baseY: number): void {
  for (let i = 0; i < xs.length; i++) {
    const pts = slateQuad(xs[i] + 96, baseY);
    B.outline(ink, pts, { w: 1.2 });
    B.stipple(ink, [pts], { density: 0.01, r: 0.5, seed: 41 + i });
  }
}
