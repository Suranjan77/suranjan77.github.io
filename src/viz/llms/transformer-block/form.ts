/**
 * Light form for "The transformer block":
 * 4 vertical token residual-stream columns rising bottom-to-top:
 * - In the Attention band, glowing cross-bridges connect tokens (strictly
 *   left-to-right when the causal mask is on).
 * - In the MLP band, each column pulses inside its own isolated optical vault
 *   (no cross-talk!) before adding back into the unbroken residual trunk.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { blockAttentionMatrix, BLOCK_TOKENS } from "./model";

export interface TransformerBlockLightState {
  causal: boolean;
  stage: number; // 0..5
}

const MAX_PHOTONS = 850;

export class TransformerBlockLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: TransformerBlockLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: TransformerBlockLightState) {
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
    const { causal, stage } = this.state;
    const mat = blockAttentionMatrix(causal);
    const { accent, counter, ink } = frame.palette;

    const n = BLOCK_TOKENS.length;
    const perStream = Math.floor(this.count * 0.65 / n);
    let slot = 0;

    // 4 unbroken vertical residual stream beams
    for (let colIdx = 0; colIdx < n; colIdx++) {
      const cx = -2.1 + colIdx * 1.4;
      for (let j = 0; j < perStream && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const u = ((j / perStream + frame.time * 0.25) % 1);
        const wy = -1.65 + u * 3.3;
        // MLP bulge around y in [0.45, 1.15]
        const inMlp = wy > 0.45 && wy < 1.15;
        const spread = inMlp ? 0.24 : 0.05;
        const wx = cx + Math.sin(j * 2.1 + frame.time * 3) * spread;
        const q = toFrame(v, wx, wy, inMlp ? 0.08 : 0.03);
        const col = inMlp && stage >= 4 ? accent : counter;
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = inMlp ? 4.4 : 3.2;
        frame.alpha[slot] = 0.26 + (stage >= 4 && inMlp ? 0.25 : 0);
        frame.free[slot] = 0;
      }
    }

    // Cross-token attention bridge photons in band y in [-0.75, -0.05]
    const rem = this.count - slot;
    for (let j = 0; j < rem && slot < this.count; j++, slot++) {
      const o = slot * 3;
      const to = j % n;
      const from = Math.floor(j / n) % n;
      const w = mat[to][from];
      if (w < 0.02) {
        frame.free[slot] = 1;
        continue;
      }
      const u = ((j * 0.618 + frame.time * 0.4) % 1);
      const xA = -2.1 + from * 1.4;
      const xB = -2.1 + to * 1.4;
      const wx = xA + (xB - xA) * u;
      const wy = -0.65 + u * 0.55;
      const q = toFrame(v, wx, wy, 0.08);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = accent[0] * 0.7 + ink[0] * 0.3;
      frame.colour[o + 1] = accent[1] * 0.7 + ink[1] * 0.3;
      frame.colour[o + 2] = accent[2] * 0.7 + ink[2] * 0.3;
      frame.size[slot] = 3.0 + 3.0 * w;
      frame.alpha[slot] = 0.16 + 0.55 * w;
      frame.free[slot] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.3);
    const { causal, stage } = this.state;
    const mat = blockAttentionMatrix(causal);
    const { accent, counter, ink } = frame.palette;

    // Attention cross-mixing zone (bottom-mid) & Isolated MLP vaults (top-mid)
    drawRectFrame(draw, v, -2.85, -0.8, 2.85, 0.0, stage === 2 ? accent : ink, stage === 2 ? 0.65 : 0.18);
    for (let i = 0; i < BLOCK_TOKENS.length; i++) {
      const cx = -2.1 + i * 1.4;
      // Unbroken vertical residual trunk
      draw.line(toFrame(v, cx, -1.65), toFrame(v, cx, 1.65), 2.0, counter, 0.55);
      // Isolated per-token MLP vault
      drawRectFrame(draw, v, cx - 0.42, 0.4, cx + 0.42, 1.2, stage === 4 ? accent : ink, stage === 4 ? 0.78 : 0.25, 0.04);
      drawCircle(draw, v, cx, -1.65, 0.12, ink, 0.85, 1.8, 20);
      drawCircle(draw, v, cx, 1.65, 0.12, accent, 0.92, 2.0, 20);
    }

    // Attention bridge lines
    for (let to = 0; to < BLOCK_TOKENS.length; to++) {
      for (let from = 0; from < BLOCK_TOKENS.length; from++) {
        const w = mat[to][from];
        if (w < 0.02) continue;
        const xA = -2.1 + from * 1.4;
        const xB = -2.1 + to * 1.4;
        draw.line(toFrame(v, xA, -0.68, 0.05), toFrame(v, xB, -0.1, 0.05), 1.0 + 2.2 * w, accent, 0.18 + 0.65 * w);
      }
    }
  }
}
