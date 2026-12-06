/**
 * Light form for "Forward noising":
 * A 2D luminous constellation dissolving into pure Gaussian snow via
 * x_t = √ᾱ(t)·x₀ + √(1 − ᾱ(t))·ε, with glowing particle journeys and a
 * bottom schedule filmstrip showing ᾱ(t) for linear vs cosine schedules.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { alphaBar, type Schedule } from "@/viz/kit/math/diffusion";
import { journey, makeCloud, noise, type Cloud } from "./model";

export interface ForwardNoisingLightState {
  schedule: Schedule;
  t: number;
  showJourneys: boolean;
}

const MAX_PHOTONS = 1200;

export class ForwardNoisingLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: ForwardNoisingLightState;
  private readonly cloud: Cloud;
  private readonly buf: Float32Array<ArrayBuffer>;

  constructor(capacity: number, private view: () => StageView | null, initial: ForwardNoisingLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
    this.cloud = makeCloud(this.count, 42);
    this.buf = new Float32Array(2 * this.count);
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.5);
    const { schedule, t } = this.state;
    const { accent, counter } = frame.palette;
    noise(this.cloud, schedule, t, this.buf);
    const a = alphaBar(schedule, t);

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const x = this.buf[2 * i] * 0.85;
      const y = this.buf[2 * i + 1] * 0.85 + 0.3;
      const q = toFrame(v, Math.max(-3.1, Math.min(3.1, x)), Math.max(-1.2, Math.min(2.1, y)));
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = accent[0] * a + counter[0] * (1 - a);
      frame.colour[o + 1] = accent[1] * a + counter[1] * (1 - a);
      frame.colour[o + 2] = accent[2] * a + counter[2] * (1 - a);
      frame.size[i] = 3.2 + 1.4 * a;
      frame.alpha[i] = 0.25 + 0.25 * a;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.5);
    const { schedule, t, showJourneys } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.15, -1.25, 3.15, 2.1, ink, 0.14);

    if (showJourneys) {
      for (let k = 0; k < 8; k++) {
        const x0: [number, number] = [this.cloud.x0[2 * k], this.cloud.x0[2 * k + 1]];
        const ep: [number, number] = [this.cloud.eps[2 * k], this.cloud.eps[2 * k + 1]];
        const pts = journey(x0, ep, schedule, 28).map(([px, py]): [number, number] => [px * 0.85, py * 0.85 + 0.3]);
        drawCurve2D(draw, v, pts, ink, 0.24, 1.2);
      }
    }

    // Bottom schedule filmstrip: ᾱ(t) curve & current t needle
    drawRectFrame(draw, v, -3.15, -2.15, 3.15, -1.4, ink, 0.14);
    const sPts: [number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      sPts.push([-3.05 + u * 6.1, -2.1 + alphaBar(schedule, u) * 0.65]);
    }
    drawCurve2D(draw, v, sPts, counter, 0.82, 1.9);
    const tx = -3.05 + t * 6.1;
    draw.line(toFrame(v, tx, -2.15), toFrame(v, tx, -1.4), 2.0, accent, 0.92);
  }
}
