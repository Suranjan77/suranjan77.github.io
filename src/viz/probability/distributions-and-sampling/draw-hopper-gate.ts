// draw-hopper-gate.ts — the grain hopper funnel, slide gate (draw: false hold handle),
// pouring stream and live n readout. Pure: strokes into a B.Ink, no DOM, no clock.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";

export const HOPPER = {
  x0: 300,
  y0: 120,
  x1: 560,
  y1: 260,
  throatLeft: 395,
  throatRight: 465,
  throatY: 250,
  gateCx: 430,
  gateCy: 258,
  gateR: 90,
  gateTop: 249,
  gateBot: 261,
  gateHalfW: 45,
  slideOpenDx: 42,
  streamDots: 14,
  readoutX: 430,
  readoutY: 304,
} as const;

/** Horizontal span [left, right] of the slide gate: closed [385, 475], open [427, 517]. */
export function gateSpan(held: boolean): readonly [number, number] {
  const dx = held ? HOPPER.slideOpenDx : 0;
  return [HOPPER.gateCx - HOPPER.gateHalfW + dx, HOPPER.gateCx + HOPPER.gateHalfW + dx];
}

/** Cuts the static funnel walls and bevel shading (hatched hopper body). */
export function drawHopper(ink: B.Ink): void {
  const { x0, y0, x1, throatLeft, throatRight, throatY, y1 } = HOPPER;
  const funnelPoly: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [throatRight, throatY],
    [throatLeft, throatY],
  ];
  B.hatch(ink, [funnelPoly], { angle: -0.7, spacing: 9, wMax: 0.7, seed: 3 });
  B.outline(ink, funnelPoly, { w: 1.8 });
  // Throat collar
  B.stroke(ink, [[throatLeft, throatY], [throatLeft, y1]], 1.6, { taper: 2 });
  B.stroke(ink, [[throatRight, throatY], [throatRight, y1]], 1.6, { taper: 2 });
}

/** Cuts the slide gate (3 entries: bar outline, pull handle, grip dot) plus 14 stream dots while pouring. */
export function drawGate(ink: B.Ink, held: boolean, n: number): void {
  const [gx0, gx1] = gateSpan(held);
  const { gateTop, gateBot, throatLeft, throatRight, y1, streamDots } = HOPPER;
  const midY = (gateTop + gateBot) / 2;

  B.outline(
    ink,
    [
      [gx0, gateTop],
      [gx1, gateTop],
      [gx1, gateBot],
      [gx0, gateBot],
    ],
    { w: 1.6 },
  );
  B.stroke(ink, [[gx1, midY], [gx1 + 10, midY]], 1.5, { taper: 2 });
  ink.dot(gx1 + 12, midY, 3.0);

  if (held && n < PILE_N) {
    const cx = (throatLeft + throatRight) / 2;
    for (let i = 0; i < streamDots; i++) {
      const t = (i + 0.5) / streamDots;
      const dx = ((i % 3) - 1) * 7;
      ink.dot(cx + dx, y1 + 4 + t * 64, 1.4);
    }
  }
}

/** Engraves the live count readout under the gate: "n = 0" … "n = 2,000". */
export function labelGateReadout(ctx: CanvasRenderingContext2D, n: number): void {
  const text = `n = ${Math.round(n).toLocaleString("en-US")}`;
  engraveText(ctx, text, HOPPER.readoutX, HOPPER.readoutY, {
    font: FONTS.roman,
    size: 18,
  });
}
