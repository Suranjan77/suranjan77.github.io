/**
 * Light form for "The diffusion training objective":
 * Collector bullseye at draggable x_t receiving conflicting noise arrows ε_i
 * from every plausible clean origin x₀, weighted by posterior responsibility.
 * The single bright amber arrow is the MSE-optimal average ε̂(x_t, t), and the
 * glowing halo radius equals the irreducible variance that MSE can never zero!
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Schedule } from "@/viz/kit/math/diffusion";
import { collectOrigins } from "./model";

export interface TrainingObjLightState {
  schedule: Schedule;
  t: number;
  xt: [number, number];
}

const MAX_PHOTONS = 750;

export class TrainingObjLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: TrainingObjLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: TrainingObjLightState) {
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
    const { schedule, t, xt } = this.state;
    const res = collectOrigins(schedule, t, xt);
    const { accent, counter } = frame.palette;

    // Photons streaming from plausible clean origins x₀ into the collector x_t
    const per = Math.max(4, Math.floor(this.count / res.candidates.length));
    let slot = 0;
    for (let i = 0; i < res.candidates.length && slot < this.count; i++) {
      const c = res.candidates[i];
      for (let j = 0; j < per && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const u = ((j / per + frame.time * 0.35) % 1);
        const wx = (c.x0[0] + (xt[0] - c.x0[0]) * u) * 0.88;
        const wy = (c.x0[1] + (xt[1] - c.x0[1]) * u) * 0.88;
        const q = toFrame(v, wx, wy, c.weight * 0.08);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0] * (1 - c.weight) + accent[0] * c.weight;
        frame.colour[o + 1] = counter[1] * (1 - c.weight) + accent[1] * c.weight;
        frame.colour[o + 2] = counter[2] * (1 - c.weight) + accent[2] * c.weight;
        frame.size[slot] = 2.4 + 3.6 * Math.sqrt(c.weight);
        frame.alpha[slot] = 0.06 + 0.55 * Math.sqrt(c.weight);
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { schedule, t, xt } = this.state;
    const res = collectOrigins(schedule, t, xt);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.85, -2.25, 2.85, 2.25, ink, 0.16);
    const px = xt[0] * 0.88;
    const py = xt[1] * 0.88;

    // Conflicting candidate ε_i arrows (cyan)
    for (const c of res.candidates) {
      if (c.weight < 0.03) continue;
      const ex = px + Math.max(-1.6, Math.min(1.6, c.eps[0] * 0.55));
      const ey = py + Math.max(-1.6, Math.min(1.6, c.eps[1] * 0.55));
      draw.line(toFrame(v, px, py, 0.05), toFrame(v, ex, ey, 0.05), 1.4, counter, 0.25 + 0.65 * c.weight);
    }

    // Optimal mean noise arrow ε̂(x_t, t) (amber)
    const mx = px + Math.max(-1.8, Math.min(1.8, res.meanEps[0] * 0.55));
    const my = py + Math.max(-1.8, Math.min(1.8, res.meanEps[1] * 0.55));
    drawArrow(draw, v, px, py, mx, my, accent, 0.96, 3.0, 0.08);

    // Irreducible variance halo around tip
    const sd = Math.min(1.2, Math.sqrt(res.irreducibleMse) * 0.35);
    drawCircle(draw, v, mx, my, sd, accent, 0.48, 1.5, 32, 0.07, true);
    drawCircle(draw, v, px, py, 0.11, ink, 0.98, 2.3, 24, 0.09);
  }
}
