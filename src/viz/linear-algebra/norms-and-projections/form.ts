/**
 * Light form for "norms and projections":
 * Expanding optical wavefronts in three media — L2 circular open mist, L1
 * orthogonal waveguide diamond, and L∞ dual perpendicular sweeping curtains —
 * plus orthogonal shadow projection and Lasso corner-locking flash.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCross, drawPolyline, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Vec2 } from "@/viz/kit/math/vec";
import { ballOutline, lineThrough, lpNorm, minNormOnLine, projectOntoLine } from "./model";

export interface NormsLightState {
  step: number;
  p: number; // 1, 2, or Infinity
  x: Vec2;
  lineDir: Vec2;
  constraintA: Vec2;
  constraintB: Vec2;
}

const MAX_PHOTONS = 600;

export class NormsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.92;
  state: NormsLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: NormsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.18, pitch: 0.22, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.4, 2.0);
    const { step, p, x, constraintA, constraintB } = this.state;
    const { accent, counter, ink } = frame.palette;

    if (step === 2) {
      // Orthogonal projection: photons gather along the residual light ray from x to its shadow
      const proj = projectOntoLine(x, this.state.lineDir);
      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        if (i < 160) {
          const u = (i / 160 + frame.time * 0.25) % 1;
          const q = toFrame(v, x[0] + (proj.point[0] - x[0]) * u, x[1] + (proj.point[1] - x[1]) * u);
          frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
          frame.colour[o] = counter[0]; frame.colour[o + 1] = counter[1]; frame.colour[o + 2] = counter[2];
          frame.size[i] = 4.2; frame.alpha[i] = 0.35; frame.free[i] = 0;
        } else {
          frame.free[i] = 1;
        }
      }
      return;
    }

    // Steps 1, 2, 4: Photons ride the expanding Lp wavefront shell
    let radius = lpNorm(x, p);
    if (step === 1) radius = 1;
    if (step === 3) {
      const { n, c } = lineThrough(constraintA, constraintB);
      const hit = minNormOnLine(n, c, p);
      radius = lpNorm(hit, p);
    }
    const outline = ballOutline(p, Math.max(0.05, radius), this.count);
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const pt = outline[i % outline.length];
      const q = toFrame(v, pt[0], pt[1]);
      const col = p === 1 ? counter : p === Infinity ? ink : accent;
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 4.6;
      frame.alpha[i] = 0.32;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.4, 2.0);
    const { step, p, x, lineDir, constraintA, constraintB } = this.state;
    const { accent, counter, ink, muted, faint } = frame.palette;

    // Axes
    draw.line(toFrame(v, -2.2, 0), toFrame(v, 2.2, 0), 1.0, faint, 0.28);
    draw.line(toFrame(v, 0, -1.8), toFrame(v, 0, 1.8), 1.0, faint, 0.28);
    drawCross(draw, v, 0, 0, 0.08, muted, 0.6);

    if (step === 0 || step === 1) {
      // Nested reference unit balls (L1 diamond, L2 circle, L∞ square)
      const shapes: [number, typeof accent][] = [
        [1, counter],
        [2, accent],
        [Infinity, ink],
      ];
      for (const [normP, col] of shapes) {
        const active = normP === p;
        const r = step === 1 ? 1 : lpNorm(x, normP);
        const pts = ballOutline(normP, Math.max(0.05, r), 96).map((pt) => toFrame(v, pt[0], pt[1], active ? 0.08 : -0.12));
        drawPolyline(draw, pts, active ? 2.2 : 1.0, col, active ? 0.94 : 0.22, true, !active);
        if (active) {
          // Volumetric luminous wavefront rim + shadow echo on the z = -0.35 optical bench
          const echo = ballOutline(normP, Math.max(0.05, r), 48).map((pt) => toFrame(v, pt[0], pt[1], -0.35));
          drawPolyline(draw, echo, 1.0, col, 0.22, true, true);
          for (let k = 0; k < pts.length; k += 2) {
            draw.ribbon(pts[k], pts[(k + 2) % pts.length], 5.5, 5.5, col, 0.26);
          }
        }
      }
      if (step === 0) {
        drawCircle(draw, v, x[0], x[1], 0.09, ink, 0.95, 1.6, 20);
        // L∞ sweeping curtains indicator when p === Infinity
        if (p === Infinity) {
          const r = lpNorm(x, Infinity);
          draw.ribbon(toFrame(v, -r, -1.7), toFrame(v, -r, 1.7), 2.5, 2.5, ink, 0.16);
          draw.ribbon(toFrame(v, r, -1.7), toFrame(v, r, 1.7), 2.5, 2.5, ink, 0.16);
          draw.ribbon(toFrame(v, -2.1, -r), toFrame(v, 2.1, -r), 2.5, 2.5, ink, 0.16);
          draw.ribbon(toFrame(v, -2.1, r), toFrame(v, 2.1, r), 2.5, 2.5, ink, 0.16);
        }
      }
      return;
    }

    if (step === 2) {
      // Orthogonal shadow onto span{lineDir}
      const dLen = Math.hypot(lineDir[0], lineDir[1]) || 1;
      const ux = lineDir[0] / dLen;
      const uy = lineDir[1] / dLen;
      draw.line(toFrame(v, -ux * 2.2, -uy * 2.2), toFrame(v, ux * 2.2, uy * 2.2), 1.6, accent, 0.75);
      const proj = projectOntoLine(x, lineDir);
      draw.ribbon(toFrame(v, 0, 0), toFrame(v, proj.point[0], proj.point[1]), 5.5, 5.5, accent, 0.65);
      draw.line(toFrame(v, x[0], x[1]), toFrame(v, proj.point[0], proj.point[1]), 1.6, counter, 0.9, true);
      drawCircle(draw, v, x[0], x[1], proj.distance, muted, 0.28, 1.0, 48, 0, true);
      drawCircle(draw, v, x[0], x[1], 0.09, ink, 0.95, 1.6, 20);
      drawCircle(draw, v, proj.point[0], proj.point[1], 0.075, accent, 0.95, 1.6, 18);
      return;
    }

    // Step 4: L1 vs L2 first-arrival contact flash on constraint line
    const { n, c } = lineThrough(constraintA, constraintB);
    const dx = constraintB[0] - constraintA[0];
    const dy = constraintB[1] - constraintA[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const midX = (constraintA[0] + constraintB[0]) * 0.5;
    const midY = (constraintA[1] + constraintB[1]) * 0.5;
    draw.ribbon(toFrame(v, midX - ux * 2.6, midY - uy * 2.6), toFrame(v, midX + ux * 2.6, midY + uy * 2.6), 3.2, 3.2, ink, 0.42);
    drawCircle(draw, v, constraintA[0], constraintA[1], 0.08, muted, 0.7, 1.3, 16);
    drawCircle(draw, v, constraintB[0], constraintB[1], 0.08, muted, 0.7, 1.3, 16);

    const hit = minNormOnLine(n, c, p);
    const r = lpNorm(hit, p);
    const col = p === 1 ? counter : accent;
    const pts = ballOutline(p, Math.max(0.05, r), 96).map((pt) => toFrame(v, pt[0], pt[1]));
    drawPolyline(draw, pts, 1.8, col, 0.85, true);
    // Bright contact flash at the minimum-norm solution!
    drawCircle(draw, v, hit[0], hit[1], 0.11, col, 1.0, 2.2, 20);
    draw.ribbon(toFrame(v, 0, 0), toFrame(v, hit[0], hit[1]), 3.5, 3.5, col, 0.55);
  }
}
