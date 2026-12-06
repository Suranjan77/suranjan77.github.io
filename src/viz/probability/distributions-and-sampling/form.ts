/**
 * Light form for "Distributions and sampling":
 * Refractive wave-glass rain: uniform photons u ∈ [0, 1] drop onto the
 * inverse-CDF curve x = F⁻¹(u) and accumulate into the PDF & glowing
 * probability band [a, b] below.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { createRng } from "@/viz/kit/math/rng";
import { distributions, drawSample, peakDensity, WINDOW, type DistributionId } from "./model";

export interface DistributionsLightState {
  distId: DistributionId;
  bandA: number;
  bandB: number;
  sampleCount: number;
  seed: number;
}

const MAX_PHOTONS = 1200;

export class DistributionsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: DistributionsLightState;
  private cachedKey = "";
  private samples: { u: number; x: number }[] = [];

  constructor(capacity: number, private view: () => StageView | null, initial: DistributionsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensureSamples(): void {
    const { distId, sampleCount, seed } = this.state;
    const key = `${distId}|${sampleCount}|${seed}`;
    if (key === this.cachedKey) return;
    this.cachedKey = key;
    const rng = createRng(seed);
    const d = distributions[distId];
    this.samples = Array.from({ length: sampleCount }, () => drawSample(d, rng));
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    this.ensureSamples();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.4);
    const { distId, bandA, bandB } = this.state;
    const d = distributions[distId];
    const peak = Math.max(0.25, peakDensity(d));
    const lo = Math.min(bandA, bandB);
    const hi = Math.max(bandA, bandB);
    const { accent, counter, ink } = frame.palette;

    const toX = (x: number) => ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0]) - 0.5) * 6.0;
    const nRain = Math.min(this.samples.length, Math.floor(this.count * 0.72));
    const nBand = this.count - nRain;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i < nRain) {
        const s = this.samples[i];
        const phase = (frame.time * 0.35 + (i * 0.6180339)) % 1;
        const wx = toX(Math.max(WINDOW[0], Math.min(WINDOW[1], s.x)));
        const yTop = 0.25 + s.u * 1.65;
        const yBot = -1.85 + Math.min(1, d.pdf(s.x) / peak) * 1.45 * ((i * 0.37) % 1);
        const wy = phase < 0.25 ? yTop - (yTop - yBot) * (phase / 0.25) : yBot;
        const inBand = s.x >= lo && s.x <= hi;
        const col = inBand ? accent : counter;
        const q = toFrame(v, wx, wy, inBand ? 0.05 : 0);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[i] = inBand ? 4.2 : 3.2;
        frame.alpha[i] = inBand ? 0.42 : 0.24;
        frame.free[i] = 0;
      } else {
        // Fill luminous density curtain under [lo, hi]
        const j = i - nRain;
        const u = (j + 0.5) / Math.max(1, nBand);
        const x = lo + u * (hi - lo);
        const h = (d.pdf(x) / peak) * 1.5;
        const wx = toX(x);
        const wy = -1.85 + h * (((j * 0.754877) % 1));
        const q = toFrame(v, wx, wy, 0.03);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
        frame.size[i] = 4.6;
        frame.alpha[i] = 0.32;
        frame.free[i] = 0;
      }
    }
    void ink;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.4);
    const { distId, bandA, bandB } = this.state;
    const d = distributions[distId];
    const peak = Math.max(0.25, peakDensity(d));
    const lo = Math.min(bandA, bandB);
    const hi = Math.max(bandA, bandB);
    const { accent, counter, ink } = frame.palette;

    const toX = (x: number) => ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0]) - 0.5) * 6.0;

    // Top CDF panel [0.25, 1.9] and bottom PDF panel [-1.85, -0.2]
    drawRectFrame(draw, v, -3.05, 0.22, 3.05, 1.95, ink, 0.14);
    drawRectFrame(draw, v, -3.05, -1.9, 3.05, -0.2, ink, 0.14);

    const cdfPts: [number, number][] = [];
    const pdfPts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const x = WINDOW[0] + (i / 140) * (WINDOW[1] - WINDOW[0]);
      const wx = toX(x);
      cdfPts.push([wx, 0.25 + d.cdf(x) * 1.65]);
      pdfPts.push([wx, -1.85 + (d.pdf(x) / peak) * 1.55]);
    }
    drawCurve2D(draw, v, cdfPts, counter, 0.78, 1.9);
    drawCurve2D(draw, v, pdfPts, ink, 0.85, 2.1);

    // Band boundaries [lo, hi] connecting CDF step to PDF area
    for (const bx of [lo, hi]) {
      const wx = toX(bx);
      const yCdf = 0.25 + d.cdf(bx) * 1.65;
      draw.line(toFrame(v, wx, -1.85), toFrame(v, wx, yCdf), 1.8, accent, 0.78, true);
      draw.line(toFrame(v, -3.05, yCdf), toFrame(v, wx, yCdf), 1.3, accent, 0.45, true);
    }
  }
}
