/**
 * Light form for "RNNs and LSTMs":
 * Concentric pulsing memory rings across time t = 0..T:
 * - Outer track (vanilla RNN h_t): pulse decays or saturates rapidly unless |w| ≈ 1.
 * - Inner lossless vault track (LSTM c_t): forget gate f ≈ 0.98 keeps both the
 *   forward memory and backward gradient ∂c_T/∂c_t alive across all T steps.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { lstmGradients, lstmStates, pulse, rnnGradients, rnnStates, type Activation } from "./model";

export interface RnnLstmLightState {
  w: number;
  forget: number;
  act: Activation;
  horizon: number;
}

const MAX_PHOTONS = 900;

export class RnnLstmLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: RnnLstmLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: RnnLstmLightState) {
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
    const { w, forget, act, horizon } = this.state;
    const xs = pulse(horizon);
    const hs = rnnStates(w, 1, xs, act);
    const rGrads = rnnGradients(w, hs, act);
    const lstm = lstmStates(forget, 1, 1, xs, 1);
    const lGrads = lstmGradients(forget, horizon);
    const { accent, counter } = frame.palette;

    const half = Math.floor(this.count / 2);
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const isLstm = i >= half;
      const j = isLstm ? i - half : i;
      const frac = j / Math.max(1, half - 1);
      const t = Math.min(horizon, Math.floor(frac * horizon));
      const gVal = isLstm ? lGrads[t] : Math.abs(rGrads[t]);
      const mag = Math.min(1, Math.log1p(gVal * 3) / Math.log(4));
      const wx = -2.9 + frac * 5.8;
      const wy = isLstm ? -0.85 + lstm.c[t] * 0.75 : 0.85 + Math.max(-1.2, Math.min(1.2, hs[t])) * 0.75;
      const col = isLstm ? counter : accent;
      const q = toFrame(v, wx, wy, mag * 0.06);

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 2.6 + 3.4 * mag;
      frame.alpha[i] = 0.08 + 0.5 * mag;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { w, forget, act, horizon } = this.state;
    const xs = pulse(horizon);
    const hs = rnnStates(w, 1, xs, act);
    const lstm = lstmStates(forget, 1, 1, xs, 1);
    const { accent, counter, ink } = frame.palette;

    // Top band: Vanilla RNN h_t; Bottom band: LSTM cell vault c_t
    drawRectFrame(draw, v, -3.0, 0.12, 3.0, 1.75, ink, 0.14);
    drawRectFrame(draw, v, -3.0, -1.75, 3.0, -0.12, ink, 0.14);
    draw.line(toFrame(v, -2.95, 0.85), toFrame(v, 2.95, 0.85), 1.0, ink, 0.16, true);
    draw.line(toFrame(v, -2.95, -0.85), toFrame(v, 2.95, -0.85), 1.0, ink, 0.16, true);

    const rnnPts: [number, number][] = [];
    const lstmPts: [number, number][] = [];
    for (let t = 0; t <= horizon; t++) {
      const wx = -2.9 + (t / Math.max(1, horizon)) * 5.8;
      const yr = 0.85 + Math.max(-0.9, Math.min(0.9, hs[t])) * 0.8;
      const yl = -0.85 + Math.max(-0.9, Math.min(0.9, lstm.c[t])) * 0.8;
      rnnPts.push([wx, yr]);
      lstmPts.push([wx, yl]);
      if (t % Math.max(1, Math.floor(horizon / 10)) === 0) {
        drawCircle(draw, v, wx, yr, 0.055, accent, 0.85, 1.6, 14);
        drawCircle(draw, v, wx, yl, 0.055, counter, 0.85, 1.6, 14);
      }
    }
    drawCurve2D(draw, v, rnnPts, accent, 0.92, 2.1);
    drawCurve2D(draw, v, lstmPts, counter, 0.92, 2.1);
  }
}
