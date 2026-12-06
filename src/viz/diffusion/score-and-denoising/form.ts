/**
 * Light form for "Score and denoising":
 * Luminous 2D score field ∇ log p_t(x) with a draggable noisy probe x_t
 * casting a Tweedie centroid arrow directly to E[x₀ | x_t] while posterior
 * responsibilities light up the plausible clean origins!
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Schedule } from "@/viz/kit/math/diffusion";
import { arrowGrid, data, probe, responsibilities } from "./model";

export interface ScoreDenoisingLightState {
  schedule: Schedule;
  t: number;
  x: number;
  y: number;
}

const MAX_PHOTONS = 900;

export class ScoreDenoisingLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: ScoreDenoisingLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: ScoreDenoisingLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { schedule, t, x, y } = this.state;
    const resp = responsibilities(data.mixture, schedule, t, x, y);
    const { accent, counter, ink } = frame.palette;
    const comps = data.mixture.components;

    const perComp = Math.max(4, Math.floor(this.count / comps.length));
    let slot = 0;
    for (let c = 0; c < comps.length && slot < this.count; c++) {
      const comp = comps[c];
      const w = resp[c];
      for (let j = 0; j < perComp && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const ang = (j / perComp) * Math.PI * 2 + c;
        const rad = comp.s * Math.sqrt((j + 0.5) / perComp) * 1.4;
        const wx = (comp.x + Math.cos(ang) * rad) * 0.9;
        const wy = (comp.y + Math.sin(ang) * rad) * 0.9;
        const q = toFrame(v, wx, wy, w * 0.1);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0] * (1 - w) + accent[0] * w + ink[0] * w * 0.3;
        frame.colour[o + 1] = counter[1] * (1 - w) + accent[1] * w + ink[1] * w * 0.3;
        frame.colour[o + 2] = counter[2] * (1 - w) + accent[2] * w + ink[2] * w * 0.3;
        frame.size[slot] = 2.6 + 3.8 * w;
        frame.alpha[slot] = 0.14 + 0.55 * w;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { schedule, t, x, y } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.85, -2.3, 2.85, 2.3, ink, 0.16);

    // Score vector compass grid
    const arrows = arrowGrid(data.mixture, schedule, t, 13, 2.6);
    for (const a of arrows) {
      const len = Math.hypot(a.sx, a.sy);
      if (len < 1e-3) continue;
      const s = Math.min(0.32, len * 0.14) / len;
      draw.line(
        toFrame(v, a.x * 0.9, a.y * 0.9),
        toFrame(v, (a.x + a.sx * s) * 0.9, (a.y + a.sy * s) * 0.9),
        1.2,
        counter,
        0.34,
      );
    }

    // Draggable noisy point x_t and Tweedie denoised centroid E[x₀ | x_t]
    const p = probe(schedule, t, x, y);
    const px = x * 0.9;
    const py = y * 0.9;
    const dx = Math.max(-2.7, Math.min(2.7, p.x0[0] * 0.9));
    const dy = Math.max(-2.2, Math.min(2.2, p.x0[1] * 0.9));
    drawArrow(draw, v, px, py, dx, dy, accent, 0.95, 2.8, 0.08);
    drawCircle(draw, v, px, py, 0.1, ink, 0.98, 2.3, 24, 0.09);
    drawCircle(draw, v, dx, dy, 0.085, accent, 0.95, 2.0, 20, 0.09);
  }
}
