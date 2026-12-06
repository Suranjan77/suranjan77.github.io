/**
 * Light form for "Convolutions":
 * Left 3D plane: 16×16 glowing input image with a sweeping 3×3 kernel window.
 * Right 3D plane: Filtered feature map where positive/negative responses glow
 * amber/cyan, linked by a 3D spotlight pyramid from the active 3×3 patch to
 * its destination output cell.
 */
import type { Pose } from "@/features/field/camera";
import { drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { at, conv2d, kernels, relu, testImage, type KernelId } from "./model";

export interface ConvolutionsLightState {
  kernelId: KernelId;
  useRelu: boolean;
  focusR: number;
  focusC: number;
}

const MAX_PHOTONS = 900;

export class ConvolutionsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: ConvolutionsLightState;
  private readonly img = testImage();

  constructor(capacity: number, private view: () => StageView | null, initial: ConvolutionsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.14, pitch: 0.14, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { kernelId, useRelu } = this.state;
    const rawOut = conv2d(this.img, kernels[kernelId].k, 1, 1);
    const out = useRelu ? relu(rawOut) : rawOut;
    const { accent, counter, ink } = frame.palette;

    let maxAbs = 0.2;
    for (let i = 0; i < out.data.length; i++) maxAbs = Math.max(maxAbs, Math.abs(out.data[i]));

    const nCells = this.img.rows * this.img.cols; // 256
    let slot = 0;

    // Input image photons (left)
    for (let r = 0; r < this.img.rows && slot < this.count; r++) {
      for (let c = 0; c < this.img.cols && slot < this.count; c++, slot++) {
        const o = slot * 3;
        const val = at(this.img, r, c);
        const wx = -3.1 + ((c + 0.5) / this.img.cols) * 2.6;
        const wy = 1.3 - ((r + 0.5) / this.img.rows) * 2.6;
        const q = toFrame(v, wx, wy, val * 0.12);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = ink[0]; frame.colour[o + 1] = ink[1]; frame.colour[o + 2] = ink[2];
        frame.size[slot] = 2.4 + 4.4 * val;
        frame.alpha[slot] = 0.08 + 0.62 * val;
        frame.free[slot] = 0;
      }
    }

    // Output feature map photons (right)
    for (let r = 0; r < out.rows && slot < this.count; r++) {
      for (let c = 0; c < out.cols && slot < this.count; c++, slot++) {
        const o = slot * 3;
        const val = at(out, r, c) / maxAbs;
        const mag = Math.min(1, Math.abs(val));
        const col = val >= 0 ? accent : counter;
        const wx = 0.5 + ((c + 0.5) / out.cols) * 2.6;
        const wy = 1.3 - ((r + 0.5) / out.rows) * 2.6;
        const q = toFrame(v, wx, wy, mag * 0.14);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = 2.2 + 4.6 * mag;
        frame.alpha[slot] = 0.06 + 0.68 * mag;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
    void nCells;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { focusR, focusC } = this.state;
    const { accent, ink } = frame.palette;

    drawRectFrame(draw, v, -3.15, -1.35, -0.45, 1.35, ink, 0.18);
    drawRectFrame(draw, v, 0.45, -1.35, 3.15, 1.35, ink, 0.18);

    // 3×3 input patch box and 3D spotlight pyramid rays to output pixel
    const cell = 2.6 / this.img.cols;
    const x0 = -3.1 + (focusC - 1) * cell;
    const x1 = -3.1 + (focusC + 2) * cell;
    const y1 = 1.3 - (focusR - 1) * cell;
    const y0 = 1.3 - (focusR + 2) * cell;
    drawRectFrame(draw, v, x0, y0, x1, y1, accent, 0.92, 0.06, 0.16);

    const ox = 0.5 + (focusC + 0.5) * cell;
    const oy = 1.3 - (focusR + 0.5) * cell;
    const dst = toFrame(v, ox, oy, 0.18);
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      draw.line(toFrame(v, cx, cy, 0.16), dst, 1.2, accent, 0.36, true);
    }
    drawRectFrame(draw, v, ox - cell * 0.5, oy - cell * 0.5, ox + cell * 0.5, oy + cell * 0.5, accent, 0.96, 0.08, 0.18);
  }
}
