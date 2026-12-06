/**
 * Light form for "Universal approximation":
 * Hinged ReLU light-wedges creasing a piecewise-linear luminous beam to hug
 * any continuous target curve (wave, bump, step), with glowing kink-hinge
 * markers along the x-axis.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { evaluate, fitOutputLayer, relu, targets, X_RANGE, type TargetId } from "./model";

export interface UnivApproxLightState {
  targetId: TargetId;
  units: number;
  showHinges: boolean;
}

const MAX_PHOTONS = 900;

export class UnivApproxLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: UnivApproxLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: UnivApproxLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private kinks(units: number): number[] {
    if (units <= 0) return [];
    return Array.from({ length: units }, (_, i) => -2.6 + ((i + 0.5) / units) * 5.2);
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.3);
    const { targetId, units } = this.state;
    const f = targets[targetId].f;
    const net = fitOutputLayer(this.kinks(units), f);
    const { accent, counter } = frame.palette;

    const half = Math.floor(this.count * 0.5);
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i < half) {
        const x = X_RANGE[0] + (i / (half - 1)) * (X_RANGE[1] - X_RANGE[0]);
        const y = evaluate(net, x);
        const q = toFrame(v, x, Math.max(-2.1, Math.min(2.1, y * 0.85)), 0.05);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
        frame.size[i] = 4.2;
        frame.alpha[i] = 0.42;
        frame.free[i] = 0;
      } else {
        const j = i - half;
        const x = X_RANGE[0] + (j / Math.max(1, this.count - half - 1)) * (X_RANGE[1] - X_RANGE[0]);
        const y = f(x);
        const q = toFrame(v, x, Math.max(-2.1, Math.min(2.1, y * 0.85)));
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
        frame.size[i] = 3.2;
        frame.alpha[i] = 0.25;
        frame.free[i] = 0;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.3);
    const { targetId, units, showHinges } = this.state;
    const f = targets[targetId].f;
    const ks = this.kinks(units);
    const net = fitOutputLayer(ks, f);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -3.05, -1.95, 3.05, 1.95, ink, 0.14);
    draw.line(toFrame(v, -3.0, 0), toFrame(v, 3.0, 0), 1.0, ink, 0.14);

    if (showHinges) {
      for (let k = 0; k < net.kinks.length; k++) {
        const c = net.kinks[k];
        const w = net.weights[k];
        const pts: [number, number][] = [];
        for (let i = 0; i <= 40; i++) {
          const x = X_RANGE[0] + (i / 40) * (X_RANGE[1] - X_RANGE[0]);
          const y = Math.max(-2.0, Math.min(2.0, w * relu(x - c) * 0.45));
          pts.push([x, y]);
        }
        drawCurve2D(draw, v, pts, counter, 0.26, 1.2);
        drawCircle(draw, v, c, Math.max(-1.9, Math.min(1.9, evaluate(net, c) * 0.85)), 0.065, accent, 0.9, 1.7, 16, 0.06);
      }
    }

    const truePts: [number, number][] = [];
    const netPts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const x = X_RANGE[0] + (i / 140) * (X_RANGE[1] - X_RANGE[0]);
      truePts.push([x, f(x) * 0.85]);
      netPts.push([x, Math.max(-2.0, Math.min(2.0, evaluate(net, x) * 0.85))]);
    }
    drawCurve2D(draw, v, truePts, ink, 0.85, 1.9, false, true, 0.03);
    drawCurve2D(draw, v, netPts, accent, 0.96, 2.3, false, false, 0.05);
  }
}
