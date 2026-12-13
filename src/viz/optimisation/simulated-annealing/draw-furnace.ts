/**
 * draw-furnace — the brick furnace with its picture-native starting-heat dial (drawn to match
 * createDial's arc exactly, from -3π/4 to 3π/4 in canvas angles where y points down) and the
 * small smith's hammer whose head dips toward the rail as the hold value rises. Pure module —
 * no DOM, no Path2D; the scene owns ink.build() and the frame.
 */
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface FurnaceDrawResult {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly dialAngle: number;
  readonly hammerTiltRad: number;
}

/** The dial's arc, identical to the registered control's from/to. */
const DIAL_FROM = (-3 * Math.PI) / 4;
const DIAL_TO = (3 * Math.PI) / 4;

/** Maps starting heat T0 in [0.1, 1.6] to dial angle in [-3π/4, 3π/4]. */
export function furnaceAngleFor(tStart: number): number {
  const u = Math.min(1, Math.max(0, (tStart - 0.1) / 1.5));
  return DIAL_FROM + u * (DIAL_TO - DIAL_FROM);
}

/** Builds B.Ink + glow Wash for the brick furnace, brass T0 dial + pointer, and small smith's hammer
 *  tilting downward by up to 0.55 rad as hammerPress goes 0 -> 1. */
export function buildFurnaceAndHammer(
  furnace: readonly [number, number, number], // [260, 300, 68]
  hammer: readonly [number, number, number],  // [610, 310, 50]
  tStart: number,
  hammerPress: number,
): FurnaceDrawResult {
  const dialAngle = furnaceAngleFor(tStart);
  const press = Math.min(1, Math.max(0, hammerPress));
  const hammerTiltRad = press * 0.55;
  const heat = Math.min(1, Math.max(0, (tStart - 0.01) / 1.59));

  const ink = new B.Ink();
  const wash = new Wash();
  const [fx, fy, fr] = furnace;

  // The brick body: a trapezoid flaring down from the dial's base, shaded as masonry.
  const body: [number, number][] = [[fx - fr - 6, fy + 10], [fx + fr + 6, fy + 10], [fx + fr + 20, fy + 152], [fx - fr - 20, fy + 152]];
  B.hatch(ink, [body], { angle: -0.5, spacing: 6, tone: () => 0.42, wMax: 1.2, seed: 2 });
  B.outline(ink, body, { w: 2.0 });

  // The arched fire mouth low in the body, with coals laid inside it.
  const mouth: [number, number][] = [[fx - 26, fy + 150], [fx - 26, fy + 98], [fx, fy + 80], [fx + 26, fy + 98], [fx + 26, fy + 150]];
  B.outline(ink, mouth, { w: 1.6 });
  for (const [dx, dy, r] of [[-14, 140, 2.4], [-4, 144, 2.8], [8, 141, 2.3], [16, 145, 2.0], [0, 133, 2.2], [-9, 128, 1.8]] as const) {
    ink.dot(fx + dx, fy + dy, r);
  }
  // The warm coal glow: the lesson's own pigment, buff when white-hot, dimmer as the bench cools.
  wash.add({ polys: [mouth], color: heat >= 0.9 ? PIGMENT.buff : PIGMENT.optimisation, alpha: 0.12 + 0.3 * heat, origin: [fx, fy + 130], t0: 0, dur: 1.0, spill: 4, seed: 4 });

  // The brass dial ring on the control's exact arc, with seven ticks and the pointer at T₀.
  const arc: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = DIAL_FROM + (i / 48) * (DIAL_TO - DIAL_FROM);
    arc.push([fx + fr * Math.cos(a), fy + fr * Math.sin(a)]);
  }
  B.stroke(ink, arc, 1.6);
  for (let k = 0; k <= 6; k++) {
    const a = DIAL_FROM + (k / 6) * (DIAL_TO - DIAL_FROM);
    B.stroke(ink, [[fx + (fr - 5) * Math.cos(a), fy + (fr - 5) * Math.sin(a)], [fx + (fr + 5) * Math.cos(a), fy + (fr + 5) * Math.sin(a)]], 1.2);
  }
  B.stroke(ink, [[fx, fy], [fx + (fr - 12) * Math.cos(dialAngle), fy + (fr - 12) * Math.sin(dialAngle)]], 2.0);
  ink.dot(fx, fy, 3.2);

  // The smith's hammer: pivot at the bottom of its press area, handle up, iron head across the
  // top; the whole tool rotates down by up to 0.55 rad as the press rises.
  const [hx, hy] = hammer;
  const pivotY = hy + 46;
  const c = Math.cos(hammerTiltRad), s = Math.sin(hammerTiltRad);
  const rot = (px: number, py: number): [number, number] => {
    const dx = px - hx, dy = py - pivotY;
    return [hx + dx * c - dy * s, pivotY + dx * s + dy * c];
  };
  B.stroke(ink, [rot(hx, pivotY), rot(hx, hy - 34)], 2.6);
  const head: [number, number][] = [rot(hx - 15, hy - 48), rot(hx + 15, hy - 48), rot(hx + 15, hy - 30), rot(hx - 15, hy - 30)];
  B.hatch(ink, [head], { angle: 0.45, spacing: 4, tone: () => 0.6, wMax: 1.4, seed: 5 });
  B.outline(ink, head, { w: 1.8 });

  return { ink, wash, dialAngle, hammerTiltRad };
}