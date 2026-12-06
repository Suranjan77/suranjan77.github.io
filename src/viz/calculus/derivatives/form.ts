/**
 * Pilot-grade 3D light instrument for "Derivatives as slopes":
 * A luminous curve f(x) floats in open dark space with NO chart frame.
 * A grazing amber secant beam links draggable jewels at x and x + h, swinging
 * onto the cyan tangent laser sight as h → 0. The laser strikes a vertical 3D
 * translucent glass slope wall on the right, while a glowing f′(x) reflection
 * ribbon floats below.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { curves, oneSidedSlopes, secantSlope, type CurveId } from "./model";

export interface DerivativesLightState {
  step: number;
  curveId: CurveId;
  x: number;
  h: number;
  traced: readonly [number, number][];
}

const MAX_PHOTONS = 950;

export class DerivativesLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: DerivativesLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: DerivativesLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.14, pitch: 0.11, zoom: 1 };
  }

  private mapTop(curveId: CurveId, cx: number, cy: number): [number, number] {
    const c = curves[curveId];
    const nx = -2.85 + ((cx - c.x[0]) / (c.x[1] - c.x[0])) * 5.4;
    const ny = -0.15 + ((cy - c.y[0]) / (c.y[1] - c.y[0])) * 2.15;
    return [nx, ny];
  }

  private mapBot(curveId: CurveId, cx: number, dfv: number): [number, number] {
    const c = curves[curveId];
    const nx = -2.85 + ((cx - c.x[0]) / (c.x[1] - c.x[0])) * 5.4;
    const clamped = Math.max(-2.5, Math.min(2.5, dfv));
    const ny = -1.42 + (clamped / 2.5) * 0.62;
    return [nx, ny];
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.4);
    const { step, curveId, x, h } = this.state;
    const c = curves[curveId];
    const { accent, counter, ink } = frame.palette;
    const showDeriv = step >= 2;

    const nCurve = Math.min(360, Math.floor(this.count * 0.45));
    const nDeriv = showDeriv ? Math.min(240, Math.floor(this.count * 0.3)) : 0;
    const nBeam = this.count - nCurve - nDeriv;

    const mSec = secantSlope(c, x, h);
    const y0 = c.f(x);
    const stationary = Math.abs(c.df(x)) < 0.06;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i < nCurve) {
        const t = i / (nCurve - 1);
        const cx = c.x[0] + t * (c.x[1] - c.x[0]);
        const [wx, wy] = this.mapTop(curveId, cx, c.f(cx));
        const near = Math.exp(-((cx - x) * (cx - x)) / 0.22);
        const q = toFrame(v, wx, wy, 0.04 * near);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = ink[0] * (0.4 + 0.6 * near);
        frame.colour[o + 1] = ink[1] * (0.4 + 0.6 * near);
        frame.colour[o + 2] = ink[2] * (0.4 + 0.6 * near);
        frame.size[i] = 3.6 + 3.2 * near;
        frame.alpha[i] = 0.22 + 0.48 * near;
        frame.free[i] = 0;
      } else if (i < nCurve + nDeriv) {
        const j = i - nCurve;
        const t = j / Math.max(1, nDeriv - 1);
        const cx = c.x[0] + t * (c.x[1] - c.x[0]);
        const [wx, wy] = this.mapBot(curveId, cx, c.df(cx));
        const near = Math.exp(-((cx - x) * (cx - x)) / 0.3);
        const q = toFrame(v, wx, wy, -0.08);
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
        frame.size[i] = 2.8 + 2.6 * near;
        frame.alpha[i] = 0.16 + 0.42 * near;
        frame.free[i] = 0;
      } else {
        // Grazing laser photons streaming out from (x, f(x)) toward the right slope wall
        const j = i - nCurve - nDeriv;
        const u = ((j / Math.max(1, nBeam) + frame.time * 0.38) % 1);
        const cx = x + (u * 2 - 0.6) * 2.2;
        const cy = y0 + mSec * (cx - x);
        if (cx < c.x[0] || cx > c.x[1] || cy < c.y[0] - 0.6 || cy > c.y[1] + 0.6) {
          frame.free[i] = 1;
          continue;
        }
        const [wx, wy] = this.mapTop(curveId, cx, cy);
        const q = toFrame(v, wx, wy, 0.08);
        const col = stationary ? ink : accent;
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[i] = 4.2;
        frame.alpha[i] = 0.42 * (1 - 0.5 * u);
        frame.free[i] = 0;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.5, 2.4);
    const { step, curveId, x, h } = this.state;
    const c = curves[curveId];
    const { accent, counter, ink, faint } = frame.palette;

    // Subtle open-space baseline hairlines (no rectangle box!)
    const [z0x, z0y] = this.mapTop(curveId, 0, 0);
    if (c.y[0] <= 0 && c.y[1] >= 0) draw.line(toFrame(v, -2.9, z0y, -0.05), toFrame(v, 2.6, z0y, -0.05), 1.0, faint, 0.22);
    if (c.x[0] <= 0 && c.x[1] >= 0) draw.line(toFrame(v, z0x, -0.25, -0.05), toFrame(v, z0x, 2.05, -0.05), 1.0, faint, 0.22);

    // Luminous curve with soft volumetric glow ribbon
    const pts: [number, number][] = [];
    for (let i = 0; i <= 120; i++) {
      const cx = c.x[0] + (i / 120) * (c.x[1] - c.x[0]);
      pts.push(this.mapTop(curveId, cx, c.f(cx)));
    }
    drawCurve2D(draw, v, pts, ink, 0.78, 2.0, false, false, 0.02);
    for (let i = 0; i < pts.length - 2; i += 2) {
      draw.ribbon(toFrame(v, pts[i][0], pts[i][1], 0.01), toFrame(v, pts[i + 2][0], pts[i + 2][1], 0.01), 5.0, 5.0, ink, 0.09);
    }

    const y0 = c.f(x);
    const pA = this.mapTop(curveId, x, y0);
    const xB = Math.min(c.x[1], x + h);
    const pB = this.mapTop(curveId, xB, c.f(xB));
    const pCorner = this.mapTop(curveId, xB, y0);
    const atKink = c.kink !== undefined && Math.abs(x - c.kink) < 0.08;
    const stationary = !atKink && Math.abs(c.df(x)) < 0.06;

    // Volumetric tangent laser sight(s)
    const drawLaser = (slope: number, col: readonly [number, number, number], intensity: number, dashed = false) => {
      const x1 = Math.max(c.x[0], x - 2.2);
      const x2 = Math.min(c.x[1], x + 2.2);
      const q1 = this.mapTop(curveId, x1, Math.max(c.y[0] - 0.35, Math.min(c.y[1] + 0.35, y0 + slope * (x1 - x))));
      const q2 = this.mapTop(curveId, x2, Math.max(c.y[0] - 0.35, Math.min(c.y[1] + 0.35, y0 + slope * (x2 - x))));
      const a3 = toFrame(v, q1[0], q1[1], 0.06);
      const b3 = toFrame(v, q2[0], q2[1], 0.06);
      draw.ribbon(a3, b3, 6.5, 6.5, col, intensity * 0.45);
      draw.line(a3, b3, 1.8, col, intensity, dashed);
    };

    if (atKink) {
      const os = oneSidedSlopes(c, c.kink!);
      drawLaser(os.left, counter, 0.92, true);
      drawLaser(os.right, accent, 0.92, true);
    } else {
      drawLaser(c.df(x), stationary ? ink : counter, stationary ? 0.98 : 0.78, true);
    }

    // Volumetric amber secant beam + rise/run light legs
    const mSec = secantSlope(c, x, h);
    drawLaser(mSec, accent, 0.92, false);
    if (h > 0.06) {
      draw.line(toFrame(v, pA[0], pA[1], 0.05), toFrame(v, pCorner[0], pCorner[1], 0.05), 1.4, accent, 0.55, true);
      draw.line(toFrame(v, pCorner[0], pCorner[1], 0.05), toFrame(v, pB[0], pB[1], 0.05), 1.4, accent, 0.55, true);
    }

    // 3D translucent glass slope wall at right edge (x = 2.85, z ∈ [-0.4, 0.4])
    const wallX = 2.88;
    draw.quad(
      toFrame(v, wallX, -0.2, -0.35),
      toFrame(v, wallX, -0.2, 0.35),
      toFrame(v, wallX, 2.0, 0.35),
      toFrame(v, wallX, 2.0, -0.35),
      counter,
      0.045,
      false,
    );
    draw.line(toFrame(v, wallX, -0.2, 0.35), toFrame(v, wallX, 2.0, 0.35), 1.2, faint, 0.4);
    const slopeNorm = Math.max(-1, Math.min(1, c.df(x) / 2.5));
    const hitY = 0.9 + slopeNorm * 0.92;
    draw.line(toFrame(v, wallX, 0.9, -0.3), toFrame(v, wallX, 0.9, 0.3), 1.1, faint, 0.4, true);
    draw.ribbon(toFrame(v, wallX, 0.9, 0.05), toFrame(v, wallX, hitY, 0.05), 7.0, 7.0, stationary ? ink : counter, 0.65);
    drawCircle(draw, v, wallX, hitY, 0.08, stationary ? ink : counter, 0.95, 2.0, 20, 0.06);

    // Draggable jewels on the curve
    drawCircle(draw, v, pA[0], pA[1], 0.105, ink, 0.98, 2.4, 24, 0.09);
    if (h > 0.03) {
      drawCircle(draw, v, pB[0], pB[1], 0.08, accent, 0.95, 2.1, 20, 0.09);
    }

    // Floating lower f'(x) reflection ribbon (steps 3–5)
    if (step >= 2) {
      const [, zeroBotY] = this.mapBot(curveId, 0, 0);
      draw.line(toFrame(v, -2.85, zeroBotY, -0.06), toFrame(v, 2.55, zeroBotY, -0.06), 1.0, faint, 0.28, true);
      const dPts: [number, number][] = [];
      for (let i = 0; i <= 110; i++) {
        const cx = c.x[0] + (i / 110) * (c.x[1] - c.x[0]);
        dPts.push(this.mapBot(curveId, cx, c.df(cx)));
      }
      drawCurve2D(draw, v, dPts, counter, 0.78, 1.9, false, false, -0.06);
      const dp = this.mapBot(curveId, x, c.df(x));
      draw.ribbon(toFrame(v, pA[0], pA[1], 0.02), toFrame(v, dp[0], dp[1], -0.06), 1.8, 1.8, counter, 0.25);
      drawCircle(draw, v, dp[0], dp[1], 0.08, stationary ? ink : counter, 0.96, 2.2, 20, -0.04);
    }
  }
}
