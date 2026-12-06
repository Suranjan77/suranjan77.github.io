/**
 * Light form for "Law of large numbers & Central limit theorem":
 * Top tier: parent lamp distribution (uniform / skewed / bimodal / edges).
 * Bottom tier: distribution of n-sample means collapsing into a Gaussian
 * bell with waist calipers showing σ / √n, overlaid with the exact Normal fit.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { createRng } from "@/viz/kit/math/rng";
import { normalPdf } from "@/viz/kit/math/stats";
import { histogram, moments, sampleMeans, shapeFrom, shapePresets, type PresetId } from "./model";

export interface LlnCltLightState {
  presetId: PresetId;
  n: number;
  seed: number;
}

const MAX_PHOTONS = 1200;

export class LlnCltLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: LlnCltLightState;
  private cachedKey = "";
  private means: Float64Array<ArrayBufferLike> = new Float64Array(0);
  private hist: Float64Array<ArrayBufferLike> = new Float64Array(48);

  constructor(capacity: number, private view: () => StageView | null, initial: LlnCltLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensureData(): void {
    const { presetId, n, seed } = this.state;
    const key = `${presetId}|${n}|${seed}`;
    if (key === this.cachedKey) return;
    this.cachedKey = key;
    const shape = shapeFrom(shapePresets[presetId].f);
    this.means = sampleMeans(shape, n, 1200, createRng(seed));
    this.hist = histogram(this.means, 0, 1, 48);
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    this.ensureData();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.4);
    const { presetId } = this.state;
    const shape = shapeFrom(shapePresets[presetId].f);
    const maxW = Math.max(0.01, ...shape.weights);
    const maxH = Math.max(1, ...this.hist);
    const { accent, counter } = frame.palette;

    const nTop = Math.floor(this.count * 0.35);
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i < nTop) {
        // Parent distribution photons
        const b = i % shape.weights.length;
        const h = (shape.weights[b] / maxW) * 1.15;
        const wx = -2.9 + ((b + 0.5) / shape.weights.length) * 5.8 + (((i * 0.618) % 1) - 0.5) * 0.14;
        const wy = 0.55 + h * ((i * 0.371) % 1);
        const q = toFrame(v, wx, wy);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
        frame.size[i] = 3.6;
        frame.alpha[i] = 0.28;
        frame.free[i] = 0;
      } else {
        // Sample-mean waterfall photons settling into the bell curve
        const j = i - nTop;
        const m = this.means[j % this.means.length];
        const bin = Math.min(47, Math.max(0, Math.floor(m * 48)));
        const h = (this.hist[bin] / maxH) * 1.75;
        const wx = -2.9 + m * 5.8;
        const wy = -1.85 + h * ((j * 0.7548) % 1);
        const q = toFrame(v, wx, wy, 0.04);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
        frame.size[i] = 3.8;
        frame.alpha[i] = 0.32;
        frame.free[i] = 0;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    this.ensureData();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.4);
    const { presetId, n } = this.state;
    const shape = shapeFrom(shapePresets[presetId].f);
    const mom = moments(shape);
    const se = mom.sd / Math.sqrt(n);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.0, 0.5, 3.0, 1.8, ink, 0.14);
    drawRectFrame(draw, v, -3.0, -1.9, 3.0, 0.1, ink, 0.14);

    // True mean μ vertical axis across both tiers
    const muX = -2.9 + mom.mean * 5.8;
    draw.line(toFrame(v, muX, -1.9), toFrame(v, muX, 1.8), 1.5, ink, 0.55, true);

    // Waist calipers at μ ± σ/√n
    const loX = -2.9 + Math.max(0, mom.mean - se) * 5.8;
    const hiX = -2.9 + Math.min(1, mom.mean + se) * 5.8;
    draw.line(toFrame(v, loX, -1.9), toFrame(v, loX, -0.05), 1.6, counter, 0.72, true);
    draw.line(toFrame(v, hiX, -1.9), toFrame(v, hiX, -0.05), 1.6, counter, 0.72, true);

    // Theoretical CLT Normal bell curve
    const peakNorm = normalPdf(mom.mean, mom.mean, Math.max(0.01, se));
    const normPts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const x = i / 140;
      const y = normalPdf(x, mom.mean, Math.max(0.01, se)) / peakNorm;
      normPts.push([-2.9 + x * 5.8, -1.85 + y * 1.78]);
    }
    drawCurve2D(draw, v, normPts, ink, 0.85, 2.0);
    void accent;
  }
}
