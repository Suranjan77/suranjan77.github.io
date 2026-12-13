/**
 * draw-crank.ts — the century crank & dial at the weathering rack head, plus the
 * brass tag ring that lifts or lowers the six tracked journey-lines.
 *
 * Pure canvas strokes, called each painted frame so the crank turns live with t
 * without recutting the static rack.
 */
import { PAL } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";

export interface CrankDraw {
  centre: readonly [number, number];
  radius: number;
  from: number;
  to: number;
  rackEdgeX: number;
}

export interface TagRingDraw {
  off: readonly [number, number];
  on: readonly [number, number];
}

const TWO_PI = Math.PI * 2;

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number): void {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TWO_PI);
  ctx.stroke();
}

/**
 * Draws the century crank, its drive shaft to the weathering rack, the dial
 * graduated 0 to 1, the halfway notch, and the handle at `handle`.
 */
export function drawCrank(
  ctx: CanvasRenderingContext2D,
  t: number,
  halfT: number,
  handle: readonly [number, number],
  o: CrankDraw,
): void {
  const [cx, cy] = o.centre;
  const r = o.radius;

  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineCap = "round";

  // Iron shaft linking the crank head to the weathering rack
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(o.rackEdgeX, cy - 4);
  ctx.lineTo(cx - r - 4, cy - 4);
  ctx.moveTo(o.rackEdgeX, cy + 4);
  ctx.lineTo(cx - r - 4, cy + 4);
  ctx.stroke();

  // Outer and inner brass dial rims
  ring(ctx, cx, cy, r, 2.6);
  ring(ctx, cx, cy, r - 11, 1.1);

  // Ten-step graduation ticks from 0 to 1 along the sweep arc
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const a = o.from + u * (o.to - o.from);
    const major = i === 0 || i === 5 || i === 10;
    const r0 = r - (major ? 16 : 11);
    const r1 = r - 2;
    ctx.lineWidth = major ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Halfway notch at halfwayTime(schedule), stained in verdigris
  const halfAngle = o.from + halfT * (o.to - o.from);
  ctx.save();
  ctx.strokeStyle = PIGMENT.diffusion;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(halfAngle) * (r - 22), cy + Math.sin(halfAngle) * (r - 22));
  ctx.lineTo(cx + Math.cos(halfAngle) * (r + 4), cy + Math.sin(halfAngle) * (r + 4));
  ctx.stroke();
  ctx.restore();

  // Active sweep arc from 0 to current t in verdigris
  const curAngle = o.from + Math.max(0, Math.min(1, t)) * (o.to - o.from);
  if (t > 0.002) {
    ctx.save();
    ctx.strokeStyle = PIGMENT.diffusion;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5.5, o.from, curAngle);
    ctx.stroke();
    ctx.restore();
  }

  // Hub and iron crank arm to the handle
  ring(ctx, cx, cy, 14, 1.8);
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, TWO_PI);
  ctx.fill();

  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(handle[0], handle[1]);
  ctx.stroke();

  // Turned wooden/brass handle grip at `handle`
  ring(ctx, handle[0], handle[1], 11, 2.4);
  ctx.beginPath();
  ctx.arc(handle[0], handle[1], 3.0, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

/** Draws the brass tag ring toggle peg (off = lowered, on = lifted). */
export function drawTagRing(ctx: CanvasRenderingContext2D, lifted: boolean, o: TagRingDraw): void {
  const [ox, oy] = o.off;
  const [nx, ny] = o.on;
  const [ax, ay] = lifted ? o.on : o.off;

  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineCap = "round";

  // Brass mounting bar and two resting pegs
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(nx, ny);
  ctx.stroke();

  ring(ctx, ox, oy, 5, 1.3);
  ring(ctx, nx, ny, 5, 1.3);

  // The movable brass tag ring itself
  ctx.strokeStyle = lifted ? PIGMENT.diffusion : PAL.ink;
  ring(ctx, ax, ay, 15, 2.6);
  ring(ctx, ax, ay, 10, 1.1);
  ctx.beginPath();
  ctx.arc(ax, ay, 2.8, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}
