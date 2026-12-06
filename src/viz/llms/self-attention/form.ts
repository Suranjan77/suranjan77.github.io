/**
 * Light form for "Self-attention":
 * Semicircular word amphitheatre: the active query token fires a scaled
 * Q·Kᵀ / √d softmax spotlight fan toward every key token, and Value photons
 * stream back along the bright beams to blend into the output vector.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { attentionWeights, TOKENS } from "./model";

export interface SelfAttentionLightState {
  queryIdx: number;
  scale: number;
  causal: boolean;
}

export function tokenArcPos(i: number): [number, number] {
  const ang = Math.PI * 0.88 - (i / (TOKENS.length - 1)) * Math.PI * 0.76;
  return [Math.cos(ang) * 2.55, Math.sin(ang) * 1.45 - 0.15];
}

const MAX_PHOTONS = 850;

export class SelfAttentionLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: SelfAttentionLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: SelfAttentionLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.04, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.3);
    const { queryIdx, scale, causal } = this.state;
    const weights = attentionWeights(queryIdx, scale, causal);
    const qPos = tokenArcPos(queryIdx);
    const { accent, counter } = frame.palette;

    // Distribute photons proportionally to softmax attention weights!
    let acc = 0;
    const cdf = weights.map((w) => (acc += w));
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const u = (i + 0.5) / this.count;
      let k = cdf.findIndex((c) => c >= u);
      if (k < 0) k = TOKENS.length - 1;
      const kPos = tokenArcPos(k);
      const t = ((i * 0.6180339 + frame.time * 0.42) % 1);
      // Curved quadratic arc from key token back to query token
      const mx = (kPos[0] + qPos[0]) * 0.5;
      const my = (kPos[1] + qPos[1]) * 0.5 - 0.55;
      const s = 1 - t;
      const wx = s * s * kPos[0] + 2 * s * t * mx + t * t * qPos[0];
      const wy = s * s * kPos[1] + 2 * s * t * my + t * t * qPos[1];
      const q = toFrame(v, wx, wy, 0.06 * weights[k]);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - t) + accent[0] * t;
      frame.colour[o + 1] = counter[1] * (1 - t) + accent[1] * t;
      frame.colour[o + 2] = counter[2] * (1 - t) + accent[2] * t;
      frame.size[i] = 3.0 + 3.2 * weights[k];
      frame.alpha[i] = 0.22 + 0.48 * weights[k];
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.3);
    const { queryIdx, scale, causal } = this.state;
    const weights = attentionWeights(queryIdx, scale, causal);
    const qPos = tokenArcPos(queryIdx);
    const { accent, counter, ink } = frame.palette;

    for (let k = 0; k < TOKENS.length; k++) {
      const kPos = tokenArcPos(k);
      const w = weights[k];
      if (w > 0.01) {
        draw.ribbon(toFrame(v, qPos[0], qPos[1], 0.04), toFrame(v, kPos[0], kPos[1], 0.04), 2.5 + 8 * w, 2.0 + 6 * w, accent, 0.08 + 0.52 * w);
      }
      const isQ = k === queryIdx;
      const masked = causal && k > queryIdx;
      drawCircle(draw, v, kPos[0], kPos[1], isQ ? 0.26 : 0.2, isQ ? accent : masked ? ink : counter, masked ? 0.18 : 0.92, isQ ? 2.6 : 1.7, 28, 0.08);
    }
  }
}
