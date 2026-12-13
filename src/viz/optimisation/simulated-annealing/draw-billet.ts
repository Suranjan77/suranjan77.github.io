/**
 * draw-billet — the metal billet riding the cooling rail's groove. Its heat T drives both the
 * warm glow Wash (PIGMENT.optimisation, PIGMENT.buff when white-hot) and the number and height
 * of wavy heat-shimmer lines rising above the ball; dense hachure shades it toward black as the
 * bench cools, an open core stays while it is hot. Pure module — the Wash paints only at draw
 * time in a browser; building here touches no DOM or Path2D.
 */
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { energy } from "./model";

export const BILLET_RADIUS = 16;

export interface BilletRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly cx: number;
  readonly cy: number;
  readonly heat: number;       // normalized [0, 1] from temp / 1.6
  readonly shimmerCount: number;
}

/** Normalizes temperature T in [0.01, 1.6] to heat in [0, 1]. */
export function billetHeat(temp: number): number {
  return Math.min(1, Math.max(0, (temp - 0.01) / (1.6 - 0.01)));
}

function circlePoly(cx: number, cy: number, r: number, n = 24): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** Builds the billet ball resting on the groove at x, its heat hachure (denser when cold, open
 *  white-hot core when hot), shimmer lines above it, and warm glow Wash. */
export function buildBillet(
  x: number,
  temp: number,
  toX: (x: number) => number,
  toY: (e: number) => number,
): BilletRender {
  // The ball's bottom tangent rests cleanly on the groove.
  const cx = toX(x);
  const cy = toY(energy(x)) - BILLET_RADIUS;
  const heat = billetHeat(temp);
  const shimmerCount = Math.round(heat * 5);

  const ink = new B.Ink();
  const ball = circlePoly(cx, cy, BILLET_RADIUS);
  // Hachure inside the ball: dark and dense as it cools toward black, a rim-weighted family with
  // an open white-hot core while the bench is hot.
  const tone = (_x: number, y: number) => {
    const d = Math.min(1, Math.hypot(_x - cx, y - cy) / BILLET_RADIUS);
    return Math.min(1, 0.2 + 0.8 * (1 - heat) + 0.35 * d * (0.4 + 0.6 * heat));
  };
  B.hatch(ink, [ball], { angle: -0.6, spacing: 3.5 + 2.5 * heat, tone, wMax: 1.8, seed: 7 });
  if (heat < 0.35) {
    // Cold iron reads as dense black: a crossing family packs the section in.
    B.hatch(ink, [ball], { angle: 0.9, spacing: 4.5 + 2 * heat, tone, wMax: 1.1, seed: 11 });
  }
  B.outline(ink, ball, { w: 1.8 });

  // Shimmer: up to five wavy heat lines rising 18..46 px above the ball (none when cold).
  for (let i = 0; i < shimmerCount; i++) {
    const off = (i - (shimmerCount - 1) / 2) * 7;
    const pts: [number, number][] = [];
    const n = 8;
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const y = cy - BILLET_RADIUS - 18 - u * (46 - 18);
      pts.push([cx + off + Math.sin(u * Math.PI * 2 + i) * 2.2, y]);
    }
    B.stroke(ink, pts, 1.0);
  }

  // The warm glow: optimisation's own pigment, buff when white-hot, fading out as it cools.
  const wash = new Wash();
  const color = heat >= 0.9 ? PIGMENT.buff : PIGMENT.optimisation;
  const alpha = 0.04 + 0.32 * heat;
  wash.add({ polys: [ball], color, alpha, origin: [cx, cy], t0: 0, dur: 1.0, spill: 5, seed: 5 });
  if (heat > 0.5) {
    // An outer halo rides over the hot ball.
    wash.add({ polys: [circlePoly(cx, cy, BILLET_RADIUS * 2.1)], color, alpha: alpha * 0.4, origin: [cx, cy], t0: 0, dur: 1.0, spill: 6, seed: 9 });
  }
  return { ink, wash, cx, cy, heat, shimmerCount };
}