/**
 * Light form for "Residuals and normalisation":
 * 60-layer perspective optical tunnel: forward activation RMS streams in amber,
 * backward gradient RMS returns in cyan. Plain networks vanish or explode
 * mid-tunnel; Residual + LayerNorm keeps both beams locked to unit brightness.
 */
import type { Pose } from "@/features/field/camera";
import { drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { makeSetup, simulate, variants, type Act, type Result, type VariantId } from "./model";

export interface ResidualsLightState {
  variantId: VariantId;
  depth: number;
  gain: number;
  act: Act;
}

const MAX_PHOTONS = 900;

export class ResidualsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: ResidualsLightState;
  private readonly setup = makeSetup(1, 60, 24, 8);
  private cachedKey = "";
  private res: Result | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: ResidualsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): Result {
    const { variantId, depth, gain, act } = this.state;
    const key = `${variantId}|${depth}|${gain.toFixed(2)}|${act}`;
    if (!this.res || key !== this.cachedKey) {
      this.cachedKey = key;
      this.res = simulate(this.setup, depth, gain, act, variants[variantId]);
    }
    return this.res;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.08, pitch: 0.06, zoom: 1 };
  }

  private logMap(val: number): number {
    const lg = Math.log10(Math.max(1e-4, Math.min(1e4, val))); // [-4, 4]
    return (lg / 4) * 1.55;
  }

  write(frame: FormFrame): void {
    const res = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { depth } = this.state;
    const { accent, counter } = frame.palette;

    const half = Math.floor(this.count / 2);
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const isBack = i >= half;
      const j = isBack ? i - half : i;
      const frac = ((j / Math.max(1, half) + frame.time * (isBack ? -0.18 : 0.18)) % 1 + 1) % 1;
      const l = Math.min(depth, Math.floor(frac * depth));
      const val = isBack ? res.backward[l] : res.forward[l];
      const wx = -2.9 + frac * 5.8;
      const wy = this.logMap(val) + (((j * 0.618) % 1) - 0.5) * 0.08;
      const col = isBack ? counter : accent;
      const q = toFrame(v, wx, wy, isBack ? 0.04 : 0);

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 3.6;
      frame.alpha[i] = 0.34;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const res = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { depth } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.0, -1.75, 3.0, 1.75, ink, 0.16);
    // Unit-scale reference horizon (10^0 = 1)
    draw.line(toFrame(v, -2.95, 0), toFrame(v, 2.95, 0), 1.2, ink, 0.28, true);

    const fwdPts: [number, number][] = [];
    const bwdPts: [number, number][] = [];
    for (let l = 0; l <= depth; l++) {
      const wx = -2.9 + (l / Math.max(1, depth)) * 5.8;
      fwdPts.push([wx, this.logMap(res.forward[l])]);
      bwdPts.push([wx, this.logMap(res.backward[l])]);
    }
    drawCurve2D(draw, v, fwdPts, accent, 0.94, 2.3);
    drawCurve2D(draw, v, bwdPts, counter, 0.94, 2.3);
  }
}
