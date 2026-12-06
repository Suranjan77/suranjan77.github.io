/**
 * Light form for "Entropy, cross-entropy and KL divergence":
 * Fixed-wattage spotlight bank over 5 next-word slits ("mat", "sofa", "floor",
 * "roof", "moon"): cyan columns show reality p, amber beams show model belief q
 * sharing unit total power, with countable halving stop ticks along the height
 * showing surprisal −log₂ q and KL divergence H(p, q) − H(p).
 */
import type { Pose } from "@/features/field/camera";
import { drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { outcomes } from "./model";

export interface EntropyLightState {
  p: readonly number[];
  q: readonly number[];
}

const MAX_PHOTONS = 900;

export class EntropyLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: EntropyLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: EntropyLightState) {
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
    const { p, q } = this.state;
    const { accent, counter } = frame.palette;

    const half = Math.floor(this.count / 2);
    // First half: reality p photons conserved across the 5 slits (cyan)
    // Second half: model q photons conserved across the 5 slits (amber)
    const placeGroup = (dist: readonly number[], startIdx: number, count: number, xOffset: number, col: readonly [number, number, number]) => {
      let acc = 0;
      const cdf = dist.map((w) => (acc += w));
      for (let j = 0; j < count; j++) {
        const idx = startIdx + j;
        const o = idx * 3;
        const u = (j + 0.5) / count;
        let k = cdf.findIndex((c) => c >= u);
        if (k < 0) k = dist.length - 1;
        const cx = -2.4 + k * 1.2 + xOffset;
        const h = Math.min(2.6, dist[k] * 3.1);
        const wx = cx + (((j * 0.6180339) % 1) - 0.5) * 0.34;
        const wy = -1.45 + h * ((j * 0.37123) % 1);
        const pos = toFrame(v, wx, wy, xOffset > 0 ? 0.04 : 0);
        frame.target[o] = pos[0]; frame.target[o + 1] = pos[1]; frame.target[o + 2] = pos[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[idx] = 4.2;
        frame.alpha[idx] = 0.36;
        frame.free[idx] = 0;
      }
    };

    placeGroup(p, 0, half, -0.22, counter);
    placeGroup(q, half, this.count - half, 0.22, accent);
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { p, q } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.15, -1.55, 3.15, 1.55, ink, 0.14);

    // Countable halving stop ticks (p = 1/2, 1/4, 1/8, 1/16) across the stage
    for (const stop of [1, 2, 3, 4]) {
      const y = -1.45 + Math.pow(0.5, stop) * 3.1;
      draw.line(toFrame(v, -3.1, y), toFrame(v, 3.1, y), 1.0, ink, 0.16, true);
    }

    for (let k = 0; k < outcomes.length; k++) {
      const cx = -2.4 + k * 1.2;
      const hp = Math.min(2.6, p[k] * 3.1);
      const hq = Math.min(2.6, q[k] * 3.1);
      drawRectFrame(draw, v, cx - 0.42, -1.45, cx - 0.03, -1.45 + hp, counter, 0.72, 0.04);
      drawRectFrame(draw, v, cx + 0.03, -1.45, cx + 0.42, -1.45 + hq, accent, 0.84, 0.05);
      // Spotlight beam from overhead rail down to q slit
      draw.ribbon(toFrame(v, cx + 0.22, 1.52), toFrame(v, cx + 0.22, -1.45 + hq), 1.5, 6.0, accent, 0.14 + 0.38 * q[k]);
    }
  }
}
