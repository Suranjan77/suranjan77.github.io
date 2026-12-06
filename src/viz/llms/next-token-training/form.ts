/**
 * Light form for "The training objective and scaling":
 * Left: Parallel teacher-forcing waterfall where every position predicts the
 * next token simultaneously — brighter columns mean higher p(true next token)
 * and lower cross-entropy loss.
 * Right: Log-log Chinchilla scaling ray showing predictable power-law decay
 * of loss as compute C spans 7 orders of magnitude.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { nextTokenProbs, scalingLoss } from "./model";

export interface NextTokenLightState {
  progress: number; // 0..1
  logCompute: number; // 18..25
}

const MAX_PHOTONS = 850;

export class NextTokenLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: NextTokenLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: NextTokenLightState) {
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
    const { progress } = this.state;
    const probs = nextTokenProbs(progress);
    const { accent, counter } = frame.palette;

    const perCol = Math.floor(this.count / probs.length);
    let slot = 0;
    for (let k = 0; k < probs.length && slot < this.count; k++) {
      const p = probs[k];
      const cx = -3.0 + (k + 0.5) * 0.46;
      const h = p * 2.4;
      for (let j = 0; j < perCol && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const u = ((j / perCol + frame.time * 0.35) % 1);
        const wx = cx + (((j * 0.618) % 1) - 0.5) * 0.24;
        const wy = -1.35 + h * u;
        const q = toFrame(v, wx, wy, 0.04);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0] * (1 - p) + accent[0] * p;
        frame.colour[o + 1] = counter[1] * (1 - p) + accent[1] * p;
        frame.colour[o + 2] = counter[2] * (1 - p) + accent[2] * p;
        frame.size[slot] = 3.2 + 1.8 * p;
        frame.alpha[slot] = 0.22 + 0.34 * p;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { progress, logCompute } = this.state;
    const probs = nextTokenProbs(progress);
    const { accent, counter, ink } = frame.palette;

    // Left: parallel teacher-forcing bars
    drawRectFrame(draw, v, -3.25, -1.45, -0.15, 1.45, ink, 0.16);
    for (let k = 0; k < probs.length; k++) {
      const cx = -3.0 + (k + 0.5) * 0.46;
      const h = probs[k] * 2.4;
      drawRectFrame(draw, v, cx - 0.16, -1.35, cx + 0.16, -1.35 + h, accent, 0.78, 0.05);
    }

    // Right: log-log scaling law curve
    drawRectFrame(draw, v, 0.3, -1.45, 3.3, 1.45, ink, 0.16);
    const toPlot = (lc: number, loss: number): [number, number] => [
      0.45 + ((lc - 18) / 7) * 2.7,
      -1.3 + ((Math.log(loss) - Math.log(1.8)) / (Math.log(4.2) - Math.log(1.8))) * 2.55,
    ];
    const pts: [number, number][] = [];
    for (let i = 0; i <= 60; i++) {
      const lc = 18 + (i / 60) * 7;
      pts.push(toPlot(lc, scalingLoss(lc)));
    }
    drawCurve2D(draw, v, pts, counter, 0.88, 2.2);
    const curPt = toPlot(logCompute, scalingLoss(logCompute));
    drawCircle(draw, v, curPt[0], curPt[1], 0.1, accent, 0.98, 2.3, 24, 0.06);
  }
}
