/**
 * Light form for "Classifier-free guidance":
 * Photon-conserving guided DDIM samples from a fixed Gaussian noise seed:
 * w = -1 is unconditional (covers all classes), w = 0 is conditional on the
 * target class, and w > 0 pushes photons away from other classes — sharpening
 * class purity while collapsing diversity and eventually overshooting off-manifold.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { data, guidedSamples, noiseStarts } from "./model";

export interface GuidanceLightState {
  cls: number;
  w: number;
  seed: number;
}

const MAX_PHOTONS = 600;

export class GuidanceLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: GuidanceLightState;
  private cachedKey = "";
  private samples: [number, number][] = [];

  constructor(capacity: number, private view: () => StageView | null, initial: GuidanceLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): [number, number][] {
    const { cls, w, seed } = this.state;
    const key = `${cls}|${w.toFixed(2)}|${seed}`;
    if (key !== this.cachedKey) {
      this.cachedKey = key;
      const starts = noiseStarts(this.count, seed);
      this.samples = guidedSamples(starts, cls, w, 24);
    }
    return this.samples;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const pts = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter } = frame.palette;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const [px, py] = pts[i] ?? [0, 0];
      const wx = Math.max(-2.9, Math.min(2.9, px * 0.85));
      const wy = Math.max(-2.2, Math.min(2.2, py * 0.85));
      const q = toFrame(v, wx, wy, 0.04);
      const off = Math.hypot(px, py) > 2.8;
      const col = off ? counter : accent;
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 4.0;
      frame.alpha[i] = 0.42;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { cls } = this.state;
    const { accent, ink } = frame.palette;

    drawRectFrame(draw, v, -2.95, -2.25, 2.95, 2.25, ink, 0.16);
    data.mixture.components.forEach((c, idx) => {
      const isTarget = data.classOf[idx] === cls;
      drawCircle(draw, v, c.x * 0.85, c.y * 0.85, c.s * 1.4, isTarget ? accent : ink, isTarget ? 0.55 : 0.18, isTarget ? 1.6 : 1.0, 20, 0, !isTarget);
    });
  }
}
