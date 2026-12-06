/**
 * Light form for "Sampling and decoding":
 * 10-beam fan radiating from the prompt emitter: temperature widens or sharpens
 * the fan, while the top-k and top-p nucleus iris physically shutters out
 * tail beams into darkness and re-concentrates all photon power into the
 * surviving nucleus!
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { CANDIDATES, decodeDistribution } from "./model";

export interface SamplingLightState {
  temperature: number;
  topK: number;
  topP: number;
}

const MAX_PHOTONS = 900;

export class SamplingLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: SamplingLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: SamplingLightState) {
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
    const { temperature, topK, topP } = this.state;
    const { probs } = decodeDistribution(temperature, topK, topP);
    const { accent, counter } = frame.palette;

    let acc = 0;
    const cdf = probs.map((p) => (acc += p));
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const u = (i + 0.5) / this.count;
      let k = cdf.findIndex((c) => c >= u);
      if (k < 0) k = 0;
      const t = ((i * 0.6180339 + frame.time * 0.45) % 1);
      const tx = -2.7 + k * 0.6;
      const ty = 1.25;
      const wx = tx * t;
      const wy = -1.55 + (ty - -1.55) * t;
      const q = toFrame(v, wx, wy, 0.04);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - t) + accent[0] * t;
      frame.colour[o + 1] = counter[1] * (1 - t) + accent[1] * t;
      frame.colour[o + 2] = counter[2] * (1 - t) + accent[2] * t;
      frame.size[i] = 3.2 + 2.2 * probs[k];
      frame.alpha[i] = 0.25 + 0.4 * probs[k];
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { temperature, topK, topP } = this.state;
    const { probs, kept } = decodeDistribution(temperature, topK, topP);
    const { accent, ink } = frame.palette;

    const src = toFrame(v, 0, -1.55, 0.05);
    drawCircle(draw, v, 0, -1.55, 0.14, ink, 0.92, 2.0, 24, 0.06);

    for (let k = 0; k < CANDIDATES.length; k++) {
      const tx = -2.7 + k * 0.6;
      const p = probs[k];
      if (kept[k]) {
        draw.ribbon(src, toFrame(v, tx, 1.25, 0.04), 2.0, 2.5 + 10 * p, accent, 0.1 + 0.55 * p);
        drawRectFrame(draw, v, tx - 0.22, 1.25, tx + 0.22, 1.25 + p * 0.65, accent, 0.85, 0.06);
      } else {
        draw.line(src, toFrame(v, tx, 1.25), 1.0, ink, 0.12, true);
      }
    }
  }
}
