/**
 * Light form for "Multi-head attention and positional encoding":
 * Top: 4 clockwork Rotary Position Embedding (RoPE) phase dials spinning at
 * geometric frequencies for position m vs position n (relative angle = (m−n)θ).
 * Bottom: 3 prismatic attention heads firing colour-coded arcs simultaneously.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { headWeights, ropeAngle } from "./model";

export interface MultiHeadLightState {
  posM: number;
  posN: number;
  activeHead: number; // -1 = all 3 heads, 0..2 = single head
}

const HEAD_COL = [
  [0.95, 0.62, 0.28] as const,
  [0.38, 0.82, 0.96] as const,
  [0.58, 0.94, 0.68] as const,
];

const MAX_PHOTONS = 750;

export class MultiHeadLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: MultiHeadLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: MultiHeadLightState) {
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
    const { activeHead, posM } = this.state;
    const heads = activeHead < 0 ? [0, 1, 2] : [activeHead];
    const perHead = Math.floor(this.count / heads.length);
    let slot = 0;

    for (const h of heads) {
      const ws = headWeights(h, 6, posM % 6);
      const col = HEAD_COL[h];
      const qx = -2.5 + (posM % 6) * 1.0;
      for (let j = 0; j < perHead && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const k = j % 6;
        const kx = -2.5 + k * 1.0;
        const u = ((j / perHead + frame.time * 0.35) % 1);
        const wx = kx + (qx - kx) * u;
        const wy = -1.45 + Math.sin(u * Math.PI) * (0.35 + 0.65 * ws[k]) + (h - 1) * 0.14;
        const q = toFrame(v, wx, wy, 0.04 * ws[k]);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = 2.6 + 3.2 * ws[k];
        frame.alpha[slot] = 0.12 + 0.55 * ws[k];
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { posM, posN } = this.state;
    const { accent, counter, ink } = frame.palette;

    // Top row: 4 clockwork RoPE frequency dials
    drawRectFrame(draw, v, -3.1, 0.1, 3.1, 1.75, ink, 0.14);
    for (let k = 0; k < 4; k++) {
      const cx = -2.25 + k * 1.5;
      const cy = 0.92;
      const r = 0.52;
      drawCircle(draw, v, cx, cy, r, ink, 0.35, 1.4, 32);
      const am = ropeAngle(posM, k);
      const an = ropeAngle(posN, k);
      drawArrow(draw, v, cx, cy, cx + Math.cos(am) * r * 0.88, cy + Math.sin(am) * r * 0.88, accent, 0.95, 2.4, 0.05);
      drawArrow(draw, v, cx, cy, cx + Math.cos(an) * r * 0.88, cy + Math.sin(an) * r * 0.88, counter, 0.95, 2.4, 0.05);
    }

    // Bottom row: 6 token nodes for prismatic multi-head arcs
    drawRectFrame(draw, v, -3.1, -1.75, 3.1, -0.1, ink, 0.14);
    for (let i = 0; i < 6; i++) {
      const x = -2.5 + i * 1.0;
      drawCircle(draw, v, x, -1.45, i === posM % 6 ? 0.12 : 0.08, i === posM % 6 ? accent : ink, 0.88, 1.8, 18, 0.06);
    }
  }
}
