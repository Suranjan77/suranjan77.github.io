/**
 * Light form for "Bayes' rule":
 * - Sieve mode: 1,000 population photons sorted through a laminar two-colour
 *   optical sieve (prevalence split vertically, test sensitivity/specificity
 *   horizontally) so rare-event false positives visibly swamp true positives.
 * - Beta mode: Prior Beta(α, β) vs Posterior Beta(α+h, β+t) light curtains
 *   sharpening around the observed heads ratio.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { betaMean, betaPdf, expectedCounts, updateBeta, type TestSetup } from "./model";

export interface BayesLightState {
  mode: "sieve" | "beta";
  setup: TestSetup;
  alpha: number;
  beta: number;
  heads: number;
  tails: number;
}

const MAX_PHOTONS = 1000;

export class BayesLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: BayesLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: BayesLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { mode, setup, alpha, beta, heads, tails } = this.state;
    const { accent, counter, ink } = frame.palette;

    if (mode === "sieve") {
      // 40 × 25 = 1000 lattice representing 1,000 people sorted into TP, FN, FP, TN
      const counts = expectedCounts(setup, this.count);
      const cols = 40;
      const rows = Math.ceil(this.count / cols);
      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        const r = Math.floor(i / cols);
        const c = i % cols;
        const wx = -2.85 + (c / (cols - 1)) * 5.7;
        const wy = 1.45 - (r / Math.max(1, rows - 1)) * 2.9;

        let col = ink;
        let alphaV = 0.14;
        let size = 3.2;
        if (i < counts.truePositive) {
          col = accent;
          alphaV = 0.78;
          size = 5.4;
        } else if (i < counts.truePositive + counts.falsePositive) {
          col = counter;
          alphaV = 0.62;
          size = 4.6;
        } else if (i < counts.truePositive + counts.falsePositive + counts.falseNegative) {
          col = accent;
          alphaV = 0.22;
          size = 3.2;
        } else {
          col = ink;
          alphaV = 0.12;
          size = 2.6;
        }
        const q = toFrame(v, wx, wy, alphaV > 0.5 ? 0.06 : 0);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[i] = size;
        frame.alpha[i] = alphaV;
        frame.free[i] = 0;
      }
      return;
    }

    // Beta-binomial mode: posterior curtain photons
    const post = updateBeta(alpha, beta, heads, tails);
    let peak = 1;
    for (let k = 1; k < 200; k++) {
      const x = k / 200;
      peak = Math.max(peak, betaPdf(x, post.alpha, post.beta), betaPdf(x, alpha, beta));
    }
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const x = (i + 0.5) / this.count;
      const pdf = betaPdf(x, post.alpha, post.beta);
      const h = (pdf / peak) * 2.8;
      const wx = -2.9 + x * 5.8;
      const wy = -1.45 + h * ((i * 0.6180339) % 1);
      const q = toFrame(v, wx, wy);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
      frame.size[i] = 3.8;
      frame.alpha[i] = 0.28;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { mode, setup, alpha, beta, heads, tails } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.0, -1.6, 3.0, 1.65, ink, 0.16);
    if (mode === "sieve") {
      // Zoom separator around positive test pool
      const counts = expectedCounts(setup, this.count);
      const posRows = Math.ceil((counts.truePositive + counts.falsePositive) / 40);
      const ySplit = 1.45 - (posRows / 25) * 2.9 - 0.06;
      draw.line(toFrame(v, -2.95, ySplit), toFrame(v, 2.95, ySplit), 1.5, accent, 0.55, true);
      return;
    }

    // Beta prior (dashed cyan) & posterior (solid amber) + posterior mean line
    const post = updateBeta(alpha, beta, heads, tails);
    let peak = 1;
    for (let k = 1; k < 200; k++) {
      const x = k / 200;
      peak = Math.max(peak, betaPdf(x, post.alpha, post.beta), betaPdf(x, alpha, beta));
    }
    const priorPts: [number, number][] = [];
    const postPts: [number, number][] = [];
    for (let i = 1; i < 160; i++) {
      const x = i / 160;
      const wx = -2.9 + x * 5.8;
      priorPts.push([wx, -1.45 + (betaPdf(x, alpha, beta) / peak) * 2.85]);
      postPts.push([wx, -1.45 + (betaPdf(x, post.alpha, post.beta) / peak) * 2.85]);
    }
    drawCurve2D(draw, v, priorPts, counter, 0.72, 1.8);
    drawCurve2D(draw, v, postPts, accent, 0.94, 2.3);
    const meanX = -2.9 + betaMean(post.alpha, post.beta) * 5.8;
    draw.line(toFrame(v, meanX, -1.5), toFrame(v, meanX, 1.55), 1.6, ink, 0.75, true);
  }
}
