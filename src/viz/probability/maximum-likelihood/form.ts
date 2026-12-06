/**
 * Light form for "Maximum likelihood":
 * Left bench: Fixed-wattage Gaussian spotlight N(μ, σ²) shining over finite
 * data slits xᵢ — moving μ or squeezing/widening σ changes the light hitting
 * every slit.
 * Right sky: (μ, σ) log-likelihood sky glowing brightest at the exact MLE
 * (μ̂, σ̂), with a draggable reticle.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { normalPdf } from "@/viz/kit/math/stats";
import { averageNll, mle } from "./model";

export interface MleLightState {
  xs: readonly number[];
  mu: number;
  sigma: number;
}

const MAX_PHOTONS = 1200;

export class MleLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: MleLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: MleLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { xs, mu, sigma } = this.state;
    const { accent, counter, ink } = frame.palette;

    // Left spotlight: fixed photon count under N(μ, σ²)
    const nSpot = Math.floor(this.count * 0.42);
    const nSky = this.count - nSpot;
    const toLeftX = (x: number) => -1.9 + ((x - 1) / 4.2) * 1.4;
    const peak = normalPdf(mu, mu, Math.max(0.25, sigma));

    for (let i = 0; i < nSpot; i++) {
      const o = i * 3;
      // Box-Muller deterministic quasi-samples from N(μ, σ²)
      const u1 = Math.max(1e-4, ((i + 0.5) / nSpot));
      const u2 = (i * 0.6180339) % 1;
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const x = mu + sigma * z;
      const wx = Math.max(-3.35, Math.min(-0.4, toLeftX(x)));
      const h = (normalPdf(x, mu, sigma) / Math.max(0.1, peak)) * 2.1;
      const wy = -1.35 + h * ((i * 0.371) % 1);
      const q = toFrame(v, wx, wy);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
      frame.size[i] = 3.6;
      frame.alpha[i] = 0.28;
      frame.free[i] = 0;
    }

    // Right (μ, σ) parameter sky: brighter where average NLL is lower (higher likelihood)
    const side = Math.floor(Math.sqrt(nSky));
    const best = mle(xs);
    const bestNll = averageNll(xs, best.mu, best.sigma);
    for (let j = 0; j < nSky; j++) {
      const idx = nSpot + j;
      const o = idx * 3;
      if (j >= side * side) {
        frame.free[idx] = 1;
        continue;
      }
      const r = Math.floor(j / side);
      const c = j % side;
      const mVal = -1.5 + (c / (side - 1)) * 5.0; // [-1.5, 3.5]
      const sVal = 0.25 + (r / (side - 1)) * 2.25; // [0.25, 2.5]
      const wx = 0.45 + (c / (side - 1)) * 2.85;
      const wy = -1.45 + (r / (side - 1)) * 2.9;
      const nll = averageNll(xs, mVal, sVal);
      const closeness = Math.exp(-(nll - bestNll) * 1.4);
      const q = toFrame(v, wx, wy);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - 0.5 * closeness) + ink[0] * (0.5 * closeness);
      frame.colour[o + 1] = counter[1] * (1 - 0.5 * closeness) + ink[1] * (0.5 * closeness);
      frame.colour[o + 2] = counter[2] * (1 - 0.5 * closeness) + ink[2] * (0.5 * closeness);
      frame.size[idx] = 2.4 + 2.6 * closeness;
      frame.alpha[idx] = 0.08 + 0.45 * closeness;
      frame.free[idx] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { xs, mu, sigma } = this.state;
    const { accent, counter, ink } = frame.palette;

    // Left frame: data slits & Gaussian spotlight envelope
    drawRectFrame(draw, v, -3.4, -1.5, -0.35, 1.55, ink, 0.16);
    const toLeftX = (x: number) => -1.9 + ((x - 1) / 4.2) * 1.4;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 100; i++) {
      const x = -3.2 + (i / 100) * 8.4;
      const y = -1.35 + Math.min(2.6, normalPdf(x, mu, sigma) * 3.8);
      const wx = toLeftX(x);
      if (wx >= -3.38 && wx <= -0.37) pts.push([wx, y]);
    }
    drawCurve2D(draw, v, pts, accent, 0.9, 2.1);

    // Data slits xᵢ glowing proportional to p(xᵢ | μ, σ)
    for (const x of xs) {
      const wx = toLeftX(x);
      if (wx < -3.35 || wx > -0.4) continue;
      const h = Math.min(2.6, normalPdf(x, mu, sigma) * 3.8);
      draw.line(toFrame(v, wx, -1.42), toFrame(v, wx, -1.35 + h), 1.6, counter, 0.78);
      drawCircle(draw, v, wx, -1.35, 0.045, ink, 0.9, 1.5, 12);
    }

    // Right frame: (μ, σ) parameter sky
    drawRectFrame(draw, v, 0.4, -1.5, 3.35, 1.55, ink, 0.16);
    const toSky = (mVal: number, sVal: number): [number, number] => [
      0.45 + ((mVal + 1.5) / 5.0) * 2.85,
      -1.45 + ((sVal - 0.25) / 2.25) * 2.9,
    ];
    const best = mle(xs);
    const [bx, by] = toSky(best.mu, best.sigma);
    drawCircle(draw, v, bx, by, 0.11, counter, 0.9, 1.8, 24);
    const [cx, cy] = toSky(mu, sigma);
    drawCircle(draw, v, cx, cy, 0.085, accent, 0.98, 2.2, 20);
  }
}
