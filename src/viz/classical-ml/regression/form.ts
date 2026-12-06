/**
 * Light form for "Linear and logistic regression":
 * - Linear mode: Quadratic light-squares of area rᵢ² glowing from each data
 *   point to the draggable regression beam y = m·x + b, plus OLS snap.
 * - Logistic mode: Sigmoid penumbra separating two classes of stars on the
 *   plane, with the decision boundary glowing where P(y = 1 | x) = 0.5.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Vec2 } from "@/viz/kit/math/vec";
import { leastSquares, predict, type Line } from "./model";

export interface RegressionLightState {
  mode: "linear" | "logistic";
  points: readonly Vec2[];
  line: Line;
  showSquares: boolean;
  /** Logistic boundary angle & bias */
  wAngle: number;
  wSharp: number;
  bias: number;
}

const MAX_PHOTONS = 1000;

export class RegressionLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: RegressionLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: RegressionLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.3, 2.5);
    const { mode, points, line, wAngle, wSharp, bias } = this.state;
    const { accent, counter, ink } = frame.palette;

    if (mode === "linear") {
      // Photons distributed along the regression beam & residual filaments
      const nBeam = Math.floor(this.count * 0.55);
      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        if (i < nBeam) {
          const x = -2.8 + (i / (nBeam - 1)) * 5.6;
          const y = Math.max(-2.4, Math.min(2.4, predict(line, x)));
          const q = toFrame(v, x, y, 0.04);
          frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
          frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
          frame.size[i] = 3.8;
          frame.alpha[i] = 0.34;
          frame.free[i] = 0;
        } else {
          const j = i - nBeam;
          const pt = points[j % points.length];
          const py = predict(line, pt[0]);
          const u = ((j * 0.6180339 + frame.time * 0.3) % 1);
          const wy = py + (pt[1] - py) * u;
          const q = toFrame(v, pt[0], Math.max(-2.5, Math.min(2.5, wy)));
          frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
          frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
          frame.size[i] = 3.2;
          frame.alpha[i] = 0.28;
          frame.free[i] = 0;
        }
      }
      return;
    }

    // Logistic sigmoid penumbra field
    const wx = Math.cos(wAngle) * wSharp;
    const wy = Math.sin(wAngle) * wSharp;
    const side = Math.floor(Math.sqrt(this.count));
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= side * side) {
        frame.free[i] = 1;
        continue;
      }
      const r = Math.floor(i / side);
      const c = i % side;
      const x = -2.7 + (c / (side - 1)) * 5.4;
      const y = -2.1 + (r / (side - 1)) * 4.2;
      const prob = 1 / (1 + Math.exp(-(wx * x + wy * y + bias)));
      const edge = Math.exp(-(((prob - 0.5) * 6) ** 2));
      const col = [
        counter[0] * (1 - prob) + accent[0] * prob + ink[0] * edge * 0.3,
        counter[1] * (1 - prob) + accent[1] * prob + ink[1] * edge * 0.3,
        counter[2] * (1 - prob) + accent[2] * prob + ink[2] * edge * 0.3,
      ];
      const q = toFrame(v, x, y);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 2.6 + 2.2 * edge;
      frame.alpha[i] = 0.14 + 0.34 * edge;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.3, 2.5);
    const { mode, points, line, showSquares, wAngle, wSharp, bias } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.95, -2.2, 2.95, 2.2, ink, 0.14);
    draw.line(toFrame(v, -2.9, 0), toFrame(v, 2.9, 0), 1.0, ink, 0.14);
    draw.line(toFrame(v, 0, -2.15), toFrame(v, 0, 2.15), 1.0, ink, 0.14);

    if (mode === "linear") {
      const ols = leastSquares(points);
      draw.line(
        toFrame(v, -2.8, Math.max(-2.2, Math.min(2.2, predict(ols, -2.8)))),
        toFrame(v, 2.8, Math.max(-2.2, Math.min(2.2, predict(ols, 2.8)))),
        1.5,
        counter,
        0.48,
        true,
      );
      draw.line(
        toFrame(v, -2.8, Math.max(-2.2, Math.min(2.2, predict(line, -2.8)))),
        toFrame(v, 2.8, Math.max(-2.2, Math.min(2.2, predict(line, 2.8)))),
        2.3,
        accent,
        0.92,
      );

      for (const [x, y] of points) {
        const yhat = predict(line, x);
        const r = y - yhat;
        if (showSquares) {
          const x0 = x;
          const x1 = x + Math.abs(r) * (x > 0 ? -1 : 1);
          const y0 = Math.min(y, yhat);
          const y1 = Math.max(y, yhat);
          drawRectFrame(draw, v, Math.min(x0, x1), y0, Math.max(x0, x1), y1, accent, 0.35, 0.045);
        }
        draw.line(toFrame(v, x, yhat), toFrame(v, x, y), 1.4, counter, 0.72);
        drawCircle(draw, v, x, y, 0.08, ink, 0.96, 2.0, 20);
      }
      return;
    }

    // Logistic decision boundary & class stars
    const wx = Math.cos(wAngle) * wSharp;
    const wy = Math.sin(wAngle) * wSharp;
    const nx = -Math.sin(wAngle);
    const ny = Math.cos(wAngle);
    const px0 = -(bias * wx) / (wx * wx + wy * wy + 1e-6);
    const py0 = -(bias * wy) / (wx * wx + wy * wy + 1e-6);
    draw.line(
      toFrame(v, px0 - nx * 3.0, py0 - ny * 3.0, 0.05),
      toFrame(v, px0 + nx * 3.0, py0 + ny * 3.0, 0.05),
      2.3,
      ink,
      0.9,
    );
    for (const [x, y] of points) {
      const cls = y > 0.35 * x ? 1 : 0;
      drawCircle(draw, v, x, y, 0.085, cls === 1 ? accent : counter, 0.96, 2.1, 20, 0.06);
    }
  }
}
