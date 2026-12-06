/**
 * Light form for "Simulated annealing":
 * Thermal photon bath suspended over a 1D double-well potential: hot amber
 * glow allows the walker to vault out of the shallow left trap via Metropolis
 * jumps exp(−ΔE / T), then cools into a crisp cyan Boltzmann distribution
 * settled in the deep right global well.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { energy, runAnnealing, type AnnealingTrace } from "./model";

export interface AnnealingLightState {
  step: number;
  tStart: number;
  cooling: number;
  seed: number;
}

const MAX_PHOTONS = 900;

export class AnnealingLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: AnnealingLightState;
  private cachedKey = "";
  private trace: AnnealingTrace | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: AnnealingLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): AnnealingTrace {
    const { tStart, cooling, seed } = this.state;
    const key = `${tStart.toFixed(2)}|${cooling.toFixed(3)}|${seed}`;
    if (!this.trace || key !== this.cachedKey) {
      this.cachedKey = key;
      this.trace = runAnnealing(120, tStart, cooling, seed);
    }
    return this.trace;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const trace = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { step } = this.state;
    const temp = trace.temps[Math.min(step, trace.temps.length - 1)];
    const heat = Math.min(1, temp / 1.8);
    const { accent, counter } = frame.palette;

    // Boltzmann equilibrium glow exp(-E(x)/T) filling the wells!
    const samples = 120;
    const weights = new Float64Array(samples);
    let maxW = 0;
    for (let i = 0; i < samples; i++) {
      const x = -3 + (i / (samples - 1)) * 6;
      const w = Math.exp(-energy(x) / Math.max(0.08, temp));
      weights[i] = w;
      if (w > maxW) maxW = w;
    }

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const idx = i % samples;
      const x = -3 + (idx / (samples - 1)) * 6;
      const e = energy(x);
      const b = weights[idx] / Math.max(1e-9, maxW);
      const wx = x * 0.98;
      const wy = -1.45 + e * 0.95 + b * 0.85 * ((i * 0.618) % 1);
      const q = toFrame(v, wx, Math.min(1.65, wy));
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - heat) + accent[0] * heat;
      frame.colour[o + 1] = counter[1] * (1 - heat) + accent[1] * heat;
      frame.colour[o + 2] = counter[2] * (1 - heat) + accent[2] * heat;
      frame.size[i] = 2.6 + 3.0 * b;
      frame.alpha[i] = 0.08 + 0.36 * b;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const trace = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { step } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.05, -1.65, 3.05, 1.75, ink, 0.14);

    // Double-well potential curve E(x)
    const pts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const x = -3 + (i / 140) * 6;
      pts.push([x * 0.98, -1.45 + energy(x) * 0.95]);
    }
    drawCurve2D(draw, v, pts, ink, 0.85, 2.1);

    // Recent trajectory hops
    const cur = Math.min(step, trace.xs.length - 1);
    const start = Math.max(0, cur - 18);
    for (let k = start; k < cur; k++) {
      const x1 = trace.xs[k];
      const x2 = trace.xs[k + 1];
      const alpha = 0.2 + 0.7 * ((k - start + 1) / Math.max(1, cur - start));
      draw.line(
        toFrame(v, x1 * 0.98, -1.45 + energy(x1) * 0.95, 0.05),
        toFrame(v, x2 * 0.98, -1.45 + energy(x2) * 0.95, 0.05),
        1.7,
        accent,
        alpha,
      );
    }

    const cx = trace.xs[cur];
    const cy = -1.45 + energy(cx) * 0.95;
    drawCircle(draw, v, cx * 0.98, cy, 0.12, accent, 0.98, 2.4, 24, 0.08);
    drawCircle(draw, v, trace.bestX * 0.98, -1.45 + trace.bestE * 0.95, 0.16, counter, 0.85, 1.8, 24, 0.07, true);
  }
}
