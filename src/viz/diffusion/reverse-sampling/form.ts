/**
 * Light form for "Reverse sampling":
 * Photons start as pure Gaussian noise at t = 1 and reverse-diffuse back into
 * crisp data constellations. Laminar deterministic DDIM trails vs braided
 * stochastic DDPM trajectories are drawn directly in linear HDR.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Run } from "./model";

export interface ReverseSamplingLightState {
  run: Run;
  tick: number;
}

const MAX_PHOTONS = 1000;

export class ReverseSamplingLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: ReverseSamplingLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: ReverseSamplingLightState) {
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
    const { run } = this.state;
    const { accent, counter } = frame.palette;
    const prog = run.done / Math.max(1, run.steps);
    const n = Math.min(this.count, run.n);

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= n) {
        frame.free[i] = 1;
        continue;
      }
      const wx = Math.max(-2.8, Math.min(2.8, run.pos[2 * i] * 0.88));
      const wy = Math.max(-2.2, Math.min(2.2, run.pos[2 * i + 1] * 0.88));
      const q = toFrame(v, wx, wy);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - prog) + accent[0] * prog;
      frame.colour[o + 1] = counter[1] * (1 - prog) + accent[1] * prog;
      frame.colour[o + 2] = counter[2] * (1 - prog) + accent[2] * prog;
      frame.size[i] = 3.0 + 1.5 * prog;
      frame.alpha[i] = 0.22 + 0.3 * prog;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { run } = this.state;
    const { accent, ink } = frame.palette;

    drawRectFrame(draw, v, -2.85, -2.25, 2.85, 2.25, ink, 0.16);
    for (const trail of run.trails) {
      if (trail.length < 2) continue;
      const pts = trail.map(([x, y]): [number, number] => [x * 0.88, y * 0.88]);
      drawCurve2D(draw, v, pts, accent, 0.72, 1.6, false, false, 0.05);
    }
  }
}
