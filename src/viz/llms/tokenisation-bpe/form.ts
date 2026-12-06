/**
 * Light form for "Tokenisation with BPE":
 * Fusing glowing letter-crystals under a fixed context spotlight rail: each
 * BPE merge fuses frequent adjacent characters into brighter, wider crystal
 * tokens and pulls the sequence further inside the context window.
 */
import type { Pose } from "@/features/field/camera";
import { drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";

export interface BpeLightState {
  tokens: readonly string[];
  rawLength: number;
}

const MAX_PHOTONS = 750;

export class BpeLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: BpeLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: BpeLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.2);
    const { tokens } = this.state;
    const { accent, counter, ink } = frame.palette;
    const n = Math.max(1, tokens.length);
    const perTok = Math.max(4, Math.floor(this.count / n));
    let slot = 0;

    for (let i = 0; i < tokens.length && slot < this.count; i++) {
      const tok = tokens[i];
      const fused = tok.length > 1;
      const col = tok === " " ? ink : fused ? accent : counter;
      const cx = -3.0 + ((i + 0.5) / n) * 6.0;
      const w = (5.6 / n) * 0.42;
      for (let j = 0; j < perTok && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const wx = cx + (((j * 0.6180339) % 1) - 0.5) * 2 * w;
        const wy = (((j * 0.37123) % 1) - 0.5) * (fused ? 0.65 : 0.38);
        const q = toFrame(v, wx, wy, fused ? 0.06 : 0);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = fused ? 4.4 : 3.2;
        frame.alpha[slot] = tok === " " ? 0.08 : fused ? 0.44 : 0.28;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.2);
    const { tokens, rawLength } = this.state;
    const { accent, counter, ink } = frame.palette;

    // Context window compression bar at top
    drawRectFrame(draw, v, -3.05, 0.95, 3.05, 1.35, ink, 0.22);
    const ratio = tokens.length / Math.max(1, rawLength);
    drawRectFrame(draw, v, -3.0, 1.0, -3.0 + ratio * 6.0, 1.3, accent, 0.85, 0.08);

    // Individual crystal token frames
    const n = Math.max(1, tokens.length);
    const step = 6.0 / n;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok === " ") continue;
      const fused = tok.length > 1;
      const x0 = -3.0 + i * step + step * 0.08;
      const x1 = -3.0 + (i + 1) * step - step * 0.08;
      drawRectFrame(draw, v, x0, fused ? -0.45 : -0.32, x1, fused ? 0.45 : 0.32, fused ? accent : counter, fused ? 0.85 : 0.45, fused ? 0.05 : 0.02);
    }
  }
}
