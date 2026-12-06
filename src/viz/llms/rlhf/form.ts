/**
 * Light form for "RLHF and preferences":
 * Side-by-side distribution comparison: cyan columns show the frozen reference
 * policy π_ref, amber columns show the RLHF-aligned policy π* ∝ π_ref·exp(r/β),
 * tethered by glowing elastic KL filaments that stretch taut as β drops and
 * probability mass floods toward high-reward (and reward-hacked!) answers.
 */
import type { Pose } from "@/features/field/camera";
import { drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { RESPONSES, rlhfPolicy } from "./model";

export interface RlhfLightState {
  beta: number;
}

const MAX_PHOTONS = 850;

export class RlhfLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: RlhfLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: RlhfLightState) {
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
    const { policy } = rlhfPolicy(this.state.beta);
    const { accent, counter } = frame.palette;

    const half = Math.floor(this.count / 2);
    const place = (dist: readonly number[], start: number, n: number, xOff: number, col: readonly [number, number, number]) => {
      let acc = 0;
      const cdf = dist.map((p) => (acc += p));
      for (let j = 0; j < n; j++) {
        const idx = start + j;
        const o = idx * 3;
        const u = (j + 0.5) / n;
        let k = cdf.findIndex((c) => c >= u);
        if (k < 0) k = dist.length - 1;
        const cx = -2.4 + k * 1.2 + xOff;
        const h = Math.min(2.6, dist[k] * 2.8);
        const wx = cx + (((j * 0.618) % 1) - 0.5) * 0.32;
        const wy = -1.45 + h * ((j * 0.371) % 1);
        const q = toFrame(v, wx, wy, xOff > 0 ? 0.04 : 0);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[idx] = 4.0;
        frame.alpha[idx] = 0.35;
        frame.free[idx] = 0;
      }
    };
    place(RESPONSES.map((r) => r.refProb), 0, half, -0.22, counter);
    place(policy, half, this.count - half, 0.22, accent);
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { policy } = rlhfPolicy(this.state.beta);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.1, -1.5, 3.1, 1.55, ink, 0.14);
    for (let k = 0; k < RESPONSES.length; k++) {
      const cx = -2.4 + k * 1.2;
      const hRef = Math.min(2.6, RESPONSES[k].refProb * 2.8);
      const hPol = Math.min(2.6, policy[k] * 2.8);
      drawRectFrame(draw, v, cx - 0.42, -1.45, cx - 0.03, -1.45 + hRef, counter, 0.65, 0.03);
      drawRectFrame(draw, v, cx + 0.03, -1.45, cx + 0.42, -1.45 + hPol, accent, 0.88, 0.05);
      // KL tension filament linking π_ref top to π* top
      draw.line(toFrame(v, cx - 0.22, -1.45 + hRef, 0.05), toFrame(v, cx + 0.22, -1.45 + hPol, 0.05), 1.6, ink, 0.65, true);
    }
  }
}
