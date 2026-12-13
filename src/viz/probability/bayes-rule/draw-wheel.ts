// draw-wheel.ts — the prevalence wheel: a cast-iron rim, six spokes with notches across
// the band, hub and pin, and the knob at the dial's handle. Pure canvas strokes, called
// every painted frame: the wheel turns live with the value, so it is never cut into ink —
// dial.js's own handle mark draws on ctx the same way. No DOM state, no clock.
import { PAL } from "@/viz/plate/engine/index.js";

export interface WheelDraw {
  centre: readonly [number, number];
  radius: number;
}

const TWO_PI = Math.PI * 2;

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number): void {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TWO_PI);
  ctx.stroke();
}

/**
 * Draw the wheel at rest-plus-turn. `turn` is how far the spoke group has rotated from
 * rest, in radians — one sweep of the dial's travel is exactly one full turn (P4 gave
 * the arc a whole circle). `handle` is `dial.position()`'s world point; it rides spoke
 * zero at every value. `o.centre`/`o.radius` come straight from LAYOUT.wheel.
 */
export function drawWheel(ctx: CanvasRenderingContext2D, turn: number, handle: readonly [number, number], o: WheelDraw): void {
  const [cx, cy] = o.centre;
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ink;
  ctx.lineCap = "round";

  ring(ctx, cx, cy, o.radius, 2.6);        // the outer rim
  ring(ctx, cx, cy, o.radius - 10, 1.1);   // the inner rim — the band between takes the notches
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2 + turn;
    const cos = Math.cos(a), sin = Math.sin(a);
    ctx.lineWidth = 1.6;                   // spoke: the hub's edge to the inner rim
    ctx.beginPath();
    ctx.moveTo(cx + 17 * cos, cy + 17 * sin);
    ctx.lineTo(cx + (o.radius - 11) * cos, cy + (o.radius - 11) * sin);
    ctx.stroke();
    ctx.lineWidth = 1.3;                   // the notch across the band where the spoke meets the rim
    ctx.beginPath();
    ctx.moveTo(cx + (o.radius - 9) * cos, cy + (o.radius - 9) * sin);
    ctx.lineTo(cx + (o.radius - 3) * cos, cy + (o.radius - 3) * sin);
    ctx.stroke();
  }
  ring(ctx, cx, cy, 16, 1.8);              // the hub
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, TWO_PI); ctx.fill();       // its pin
  ring(ctx, handle[0], handle[1], 9, 2.4); // the knob at the dial's handle, straddling the rim
  ctx.beginPath(); ctx.arc(handle[0], handle[1], 2.4, 0, TWO_PI); ctx.fill();
  ctx.restore();
}
