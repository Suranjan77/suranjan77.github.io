/**
 * Light form for "Bias, variance and overfitting":
 * 24-world polynomial curve superposition glowing in linear HDR: low degree
 * collapses into a rigid off-target line (high bias), high degree explodes into
 * a wild variance fan, and ridge λ calms the fan back onto the true sine wave.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { ensemble, grid, predict, truth, type Ensemble } from "./model";

export interface BiasVarianceLightState {
  seed: number;
  n: number;
  degree: number;
  lambda: number;
  showAll: boolean;
}

const MAX_PHOTONS = 1000;

export class BiasVarianceLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: BiasVarianceLightState;
  private cachedKey = "";
  private ens: Ensemble | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: BiasVarianceLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): Ensemble {
    const { seed, n, degree, lambda } = this.state;
    const key = `${seed}|${n}|${degree}|${lambda.toFixed(4)}`;
    if (!this.ens || key !== this.cachedKey) {
      this.cachedKey = key;
      this.ens = ensemble(seed, n, degree, lambda, 18);
    }
    return this.ens;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const ens = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.3);
    const { accent, counter } = frame.palette;
    const nFits = ens.fits.length;
    const perFit = Math.max(12, Math.floor(this.count / nFits));
    let slot = 0;

    for (let f = 0; f < nFits && slot < this.count; f++) {
      const fit = ens.fits[f];
      for (let j = 0; j < perFit && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const x = -1 + (j / Math.max(1, perFit - 1)) * 2;
        const y = predict(fit, x);
        if (Math.abs(y) > 2.2) {
          frame.free[slot] = 1;
          continue;
        }
        const q = toFrame(v, x * 2.9, y * 0.92);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = f === 0 ? accent[0] : counter[0];
        frame.colour[o + 1] = f === 0 ? accent[1] : counter[1];
        frame.colour[o + 2] = f === 0 ? accent[2] : counter[2];
        frame.size[slot] = f === 0 ? 4.4 : 2.8;
        frame.alpha[slot] = f === 0 ? 0.55 : 0.14;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const ens = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.3);
    const { showAll } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.0, -1.95, 3.0, 1.95, ink, 0.14);

    // Superposition of ensemble fits
    if (showAll) {
      for (let f = 0; f < Math.min(14, ens.fits.length); f++) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 80; i++) {
          const x = -1 + (i / 80) * 2;
          const y = Math.max(-2.1, Math.min(2.1, predict(ens.fits[f], x)));
          pts.push([x * 2.9, y * 0.92]);
        }
        drawCurve2D(draw, v, pts, counter, 0.22, 1.2);
      }
    }

    // True underlying sine wave (dashed pearl-white)
    const truthPts: [number, number][] = [];
    const meanPts: [number, number][] = [];
    for (let i = 0; i < grid.length; i += 2) {
      const x = grid[i];
      truthPts.push([x * 2.9, truth(x) * 0.92]);
      meanPts.push([x * 2.9, Math.max(-2.1, Math.min(2.1, ens.mean[i])) * 0.92]);
    }
    drawCurve2D(draw, v, truthPts, ink, 0.88, 2.0, false, true, 0.04);
    drawCurve2D(draw, v, meanPts, accent, 0.96, 2.4, false, false, 0.06);

    // Sample #0 training points
    const s0 = ens.samples[0];
    for (let i = 0; i < s0.x.length; i++) {
      drawCircle(draw, v, s0.x[i] * 2.9, Math.max(-2.0, Math.min(2.0, s0.y[i])) * 0.92, 0.07, ink, 0.9, 1.8, 16, 0.07);
    }
  }
}
