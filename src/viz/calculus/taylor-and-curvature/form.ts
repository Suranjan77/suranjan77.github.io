/**
 * Pilot-grade 3D light instrument for "Taylor series and curvature":
 * Open dark space (no chart box!): a local parabolic Taylor headlight (order
 * 0, 1, or 2) illuminates a dark curve around draggable jewel `a`, while
 * volumetric bouncing gradient-descent step arcs leap across the valley walls
 * — settling smoothly below η = 1/λ, oscillating below 2/λ, and exploding in
 * coral past 2/λ!
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { descend, etaLimit, makeFns, taylor, type FnId } from "./model";

export interface TaylorLightState {
  step: number;
  fnId: FnId;
  a: number;
  order: 0 | 1 | 2;
  lambda: number;
  eta: number;
  steps: number;
}

const MAX_PHOTONS = 950;

export class TaylorLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: TaylorLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: TaylorLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.14, pitch: 0.12, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { fnId, a, order, lambda } = this.state;
    const fn = makeFns(lambda)[fnId];
    const poly = taylor(fn, a, order);
    const { counter, ink } = frame.palette;

    const mapPt = (x: number, y: number): [number, number] => [
      (x / 3) * 3.1,
      -1.55 + ((Math.max(fn.y[0] - 0.5, Math.min(fn.y[1] + 0.5, y)) - fn.y[0]) / (fn.y[1] - fn.y[0])) * 3.1,
    ];

    const nCurve = Math.floor(this.count * 0.55);
    const nPoly = this.count - nCurve;
    const reach = order === 0 ? 0.35 : order === 1 ? 0.85 : 1.85;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i < nCurve) {
        const x = -3 + (i / (nCurve - 1)) * 6;
        const [wx, wy] = mapPt(x, fn.f(x));
        const glow = 0.18 + 0.82 * Math.exp(-((x - a) ** 2) / reach);
        const q = toFrame(v, wx, wy, 0.02);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = ink[0] * glow; frame.colour[o + 1] = ink[1] * glow; frame.colour[o + 2] = ink[2] * glow;
        frame.size[i] = 3.2 + 2.8 * glow;
        frame.alpha[i] = 0.14 + 0.45 * glow;
        frame.free[i] = 0;
      } else {
        const j = i - nCurve;
        const x = -3 + (j / Math.max(1, nPoly - 1)) * 6;
        const y = poly(x);
        if (y < fn.y[0] - 0.5 || y > fn.y[1] + 0.5) { frame.free[i] = 1; continue; }
        const [wx, wy] = mapPt(x, y);
        const near = Math.exp(-((x - a) ** 2) / (reach * 1.4));
        const q = toFrame(v, wx, wy, 0.06);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
        frame.size[i] = 3.4 + 2.2 * near;
        frame.alpha[i] = 0.12 + 0.42 * near;
        frame.free[i] = 0;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.3);
    const { step, fnId, a, order, lambda, eta, steps } = this.state;
    const fn = makeFns(lambda)[fnId];
    const poly = taylor(fn, a, order);
    const { accent, counter, ink } = frame.palette;

    const mapPt = (x: number, y: number): [number, number] => [
      (x / 3) * 3.1,
      -1.55 + ((Math.max(fn.y[0] - 0.4, Math.min(fn.y[1] + 0.4, y)) - fn.y[0]) / (fn.y[1] - fn.y[0])) * 3.1,
    ];

    // True curve f(x) floating in open space
    const fPts: [number, number][] = [];
    for (let i = 0; i <= 130; i++) {
      const x = -3 + (i / 130) * 6;
      fPts.push(mapPt(x, fn.f(x)));
    }
    drawCurve2D(draw, v, fPts, ink, 0.65, 1.9);

    // Volumetric cyan Taylor headlight ribbon
    const tPts: [number, number][] = [];
    for (let i = 0; i <= 110; i++) {
      const x = -3 + (i / 110) * 6;
      const y = poly(x);
      if (y >= fn.y[0] - 0.35 && y <= fn.y[1] + 0.35) tPts.push(mapPt(x, y));
    }
    if (tPts.length >= 2) {
      drawCurve2D(draw, v, tPts, counter, 0.9, 2.1, false, false, 0.05);
      for (let i = 0; i < tPts.length - 2; i += 2) {
        draw.ribbon(toFrame(v, tPts[i][0], tPts[i][1], 0.04), toFrame(v, tPts[i + 2][0], tPts[i + 2][1], 0.04), 6.0, 6.0, counter, 0.16);
      }
    }

    // Luminous bouncing gradient-descent step arcs (steps 2+)
    if (step >= 2 && steps > 0) {
      const diverging = fn.d2(a) > 0 && eta >= etaLimit(fn.d2(a));
      const arcCol = diverging ? ([0.98, 0.4, 0.38] as const) : accent;
      const xs = descend(fn, a, eta, steps);
      for (let k = 0; k < xs.length - 1; k++) {
        const x1 = xs[k];
        const x2 = xs[k + 1];
        if (Math.abs(x1) > 3.2 || Math.abs(x2) > 3.2) break;
        const p1 = mapPt(x1, fn.f(x1));
        const p2 = mapPt(x2, fn.f(x2));
        const alpha = Math.max(0.28, 0.94 - k * 0.06);
        // Parabolic jump arc lifted slightly in z and y
        const midX = (p1[0] + p2[0]) * 0.5;
        const midY = Math.max(p1[1], p2[1]) + 0.28;
        draw.ribbon(toFrame(v, p1[0], p1[1], 0.08), toFrame(v, midX, midY, 0.14), 4.5, 4.5, arcCol, alpha * 0.55);
        draw.ribbon(toFrame(v, midX, midY, 0.14), toFrame(v, p2[0], p2[1], 0.08), 4.5, 4.5, arcCol, alpha * 0.55);
        drawCircle(draw, v, p2[0], p2[1], 0.07, arcCol, alpha, 2.0, 18, 0.09);
      }
    }

    const pa = mapPt(a, fn.f(a));
    drawCircle(draw, v, pa[0], pa[1], 0.11, ink, 0.98, 2.4, 24, 0.1);
  }
}
