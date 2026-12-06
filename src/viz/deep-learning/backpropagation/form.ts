/**
 * Light form for "Backpropagation":
 * Left: Live 2-2-1 XOR probability sheet bending two hidden half-planes onto
 * the four XOR corners as training steps run.
 * Right: Glowing chord web of the 2-2-1 network where chord thickness & hue
 * reflect live weights and backward blame gradients.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { forward, XOR, type Params } from "./model";

export interface BackpropLightState {
  params: Params;
}

const MAX_PHOTONS = 1024;

export class BackpropLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: BackpropLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: BackpropLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { params } = this.state;
    const { accent, counter, ink } = frame.palette;

    const side = Math.floor(Math.sqrt(this.count));
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= side * side) {
        frame.free[i] = 1;
        continue;
      }
      const r = Math.floor(i / side);
      const c = i % side;
      const x1 = -0.3 + (c / (side - 1)) * 1.6;
      const x2 = -0.3 + (r / (side - 1)) * 1.6;
      const p = forward(params, [x1, x2], 0).p;
      const edge = Math.exp(-(((p - 0.5) * 7) ** 2));
      const wx = -3.1 + (c / (side - 1)) * 2.8;
      const wy = -1.4 + (r / (side - 1)) * 2.8;
      const q = toFrame(v, wx, wy, edge * 0.06);

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - p) + accent[0] * p + ink[0] * edge * 0.35;
      frame.colour[o + 1] = counter[1] * (1 - p) + accent[1] * p + ink[1] * edge * 0.35;
      frame.colour[o + 2] = counter[2] * (1 - p) + accent[2] * p + ink[2] * edge * 0.35;
      frame.size[i] = 2.6 + 2.2 * edge;
      frame.alpha[i] = 0.16 + 0.36 * edge;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.3);
    const { params } = this.state;
    const [w11, w12, w21, w22, , , v1, v2] = params;
    const { accent, counter, ink } = frame.palette;

    // Left panel: XOR 2D probability field
    drawRectFrame(draw, v, -3.15, -1.45, -0.25, 1.45, ink, 0.16);
    const toLeft = (x1: number, x2: number): [number, number] => [
      -3.1 + ((x1 + 0.3) / 1.6) * 2.8,
      -1.4 + ((x2 + 0.3) / 1.6) * 2.8,
    ];
    for (const { x, y } of XOR) {
      const [wx, wy] = toLeft(x[0], x[1]);
      drawCircle(draw, v, wx, wy, 0.13, y === 1 ? accent : counter, 0.98, 2.4, 24, 0.08);
    }

    // Right panel: 2-2-1 neural chord web
    drawRectFrame(draw, v, 0.35, -1.45, 3.25, 1.45, ink, 0.16);
    const xNodes: [number, number][] = [[0.85, 0.65], [0.85, -0.65]];
    const hNodes: [number, number][] = [[1.85, 0.72], [1.85, -0.72]];
    const oNode: [number, number] = [2.8, 0];

    const chord = (a: [number, number], b: [number, number], w: number) => {
      const col = w >= 0 ? accent : counter;
      const alpha = Math.min(0.95, 0.25 + Math.abs(w) * 0.2);
      const width = Math.min(3.4, 1.1 + Math.abs(w) * 0.45);
      draw.line(toFrame(v, a[0], a[1], 0.04), toFrame(v, b[0], b[1], 0.04), width, col, alpha);
    };
    chord(xNodes[0], hNodes[0], w11);
    chord(xNodes[1], hNodes[0], w12);
    chord(xNodes[0], hNodes[1], w21);
    chord(xNodes[1], hNodes[1], w22);
    chord(hNodes[0], oNode, v1);
    chord(hNodes[1], oNode, v2);

    for (const n of [...xNodes, ...hNodes, oNode]) {
      drawCircle(draw, v, n[0], n[1], 0.16, ink, 0.88, 1.9, 24, 0.06);
    }
  }
}
