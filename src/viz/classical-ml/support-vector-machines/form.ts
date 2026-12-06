/**
 * Light form for "Support vector machines":
 * Luminous margin street where |f(x)| < 1 glows dark/clear between the two
 * class fields, and ONLY the load-bearing support vectors (αᵢ > 1e-3) ignite
 * with bright pillar rings holding the hyperplane or RBF/poly kernel contour.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { LabelledPoint } from "../shared/data";
import { decision, trainSvm, type KernelId, type Svm } from "./model";

export interface SvmLightState {
  points: readonly LabelledPoint[];
  kernelId: KernelId;
  C: number;
  gamma: number;
}

const MAX_PHOTONS = 1024;

export class SvmLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: SvmLightState;
  private cachedKey = "";
  private svm: Svm | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: SvmLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): Svm {
    const { points, kernelId, C, gamma } = this.state;
    const key = `${points.length}|${points[0]?.x.toFixed(2)}|${kernelId}|${C.toFixed(3)}|${gamma.toFixed(2)}`;
    if (!this.svm || key !== this.cachedKey) {
      this.cachedKey = key;
      this.svm = trainSvm(points, { id: kernelId, gamma, degree: 3 }, C, 1e-3, 180);
    }
    return this.svm;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const svm = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter, ink } = frame.palette;
    const side = Math.floor(Math.sqrt(this.count));

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= side * side) {
        frame.free[i] = 1;
        continue;
      }
      const r = Math.floor(i / side);
      const c = i % side;
      const x = -2.6 + (c / (side - 1)) * 5.2;
      const y = -2.2 + (r / (side - 1)) * 4.4;
      const f = decision(svm, x, y);
      const onBoundary = Math.exp(-(f * f) / 0.04);
      const onMargin = Math.exp(-((Math.abs(f) - 1) ** 2) / 0.05);
      const inStreet = Math.abs(f) < 1;
      const col = f >= 0 ? accent : counter;
      const q = toFrame(v, x, y, onBoundary * 0.06);

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0] * (1 - 0.7 * onBoundary) + ink[0] * (0.7 * onBoundary + 0.25 * onMargin);
      frame.colour[o + 1] = col[1] * (1 - 0.7 * onBoundary) + ink[1] * (0.7 * onBoundary + 0.25 * onMargin);
      frame.colour[o + 2] = col[2] * (1 - 0.7 * onBoundary) + ink[2] * (0.7 * onBoundary + 0.25 * onMargin);
      frame.size[i] = 2.5 + 2.8 * onBoundary + 1.4 * onMargin;
      frame.alpha[i] = Math.min(0.8, (inStreet ? 0.07 : 0.2) + 0.52 * onBoundary + 0.26 * onMargin);
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const svm = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.75, -2.3, 2.75, 2.3, ink, 0.16);

    svm.points.forEach((pt, idx) => {
      const col = pt.c === 1 ? accent : counter;
      const isSV = svm.alpha[idx] > 1e-3;
      drawCircle(draw, v, pt.x, pt.y, 0.075, col, 0.92, 1.9, 18, 0.06);
      if (isSV) {
        drawCircle(draw, v, pt.x, pt.y, 0.15, ink, 0.92, 1.8, 24, 0.07, true);
      }
    });
  }
}
