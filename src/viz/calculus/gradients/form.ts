/**
 * Pilot-grade 3D light instrument for "Partial derivatives and gradients":
 * A sculpted 3D contour-waterline terrain floats in open darkness with TWO
 * intersecting translucent glass slice planes (x-cut and y-cut) passing through
 * the draggable glowing probe, a volumetric amber gradient beacon ∇f standing
 * perpendicular to the iso-contour, a draggable cyan directional lantern u
 * whose beam intensity glows with ∇f · u, and flowing steepest streams.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { contourDirection, directionalDerivative, steepestPath, surfaces, unit, type SurfaceId } from "./model";

export interface GradientsLightState {
  step: number;
  surfaceId: SurfaceId;
  x: number;
  y: number;
  theta: number;
}

const MAX_PHOTONS = 1400;

export class GradientsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: GradientsLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: GradientsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.28, pitch: 0.42, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { surfaceId, x, y } = this.state;
    const s = surfaces[surfaceId];
    const { accent, counter, ink } = frame.palette;

    const side = Math.floor(Math.sqrt(this.count));
    const nGrid = side * side;
    const [x0, x1] = s.domain.x;
    const [y0, y1] = s.domain.y;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= nGrid) { frame.free[i] = 1; continue; }
      const r = Math.floor(i / side);
      const c = i % side;
      const sx = x0 + (c / (side - 1)) * (x1 - x0);
      const sy = y0 + (r / (side - 1)) * (y1 - y0);
      const fval = s.f(sx, sy);
      const z = Math.max(-1.15, Math.min(1.35, fval * 0.3));
      const wx = ((sx - x0) / (x1 - x0) - 0.5) * 4.8;
      const wy = ((sy - y0) / (y1 - y0) - 0.5) * 4.0;
      const q = toFrame(v, wx, wy, z);

      const band = Math.abs(((fval * 2.2) % 1 + 1) % 1 - 0.5);
      const onContour = band < 0.08 ? 1 : 0;
      const nearPt = Math.exp(-((sx - x) ** 2 + (sy - y) ** 2) / 0.5);
      const col = fval >= 0 ? accent : counter;

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0] * (1 - 0.45 * onContour) + ink[0] * (0.45 * onContour);
      frame.colour[o + 1] = col[1] * (1 - 0.45 * onContour) + ink[1] * (0.45 * onContour);
      frame.colour[o + 2] = col[2] * (1 - 0.45 * onContour) + ink[2] * (0.45 * onContour);
      frame.size[i] = 2.5 + 2.4 * onContour + 1.8 * nearPt;
      frame.alpha[i] = Math.min(0.8, 0.1 + 0.32 * onContour + 0.32 * nearPt);
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { step, surfaceId, x, y, theta } = this.state;
    const s = surfaces[surfaceId];
    const { accent, counter, ink } = frame.palette;
    const [x0, x1] = s.domain.x;
    const [y0, y1] = s.domain.y;

    const toW = (sx: number, sy: number): [number, number] => [
      ((sx - x0) / (x1 - x0) - 0.5) * 4.8,
      ((sy - y0) / (y1 - y0) - 0.5) * 4.0,
    ];
    const zAt = (sx: number, sy: number) => Math.max(-1.15, Math.min(1.35, s.f(sx, sy) * 0.3));
    const to3 = (sx: number, sy: number, dz = 0.04): readonly [number, number, number] => {
      const [wx, wy] = toW(sx, sy);
      return toFrame(v, wx, wy, zAt(sx, sy) + dz);
    };

    // Two orthogonal translucent 3D glass slice panes intersecting at (x, y)
    const [px, py] = toW(x, y);
    const sliceAlpha = step === 0 ? 0.065 : 0.024;
    draw.quad(toFrame(v, -2.4, py, -0.9), toFrame(v, 2.4, py, -0.9), toFrame(v, 2.4, py, 1.15), toFrame(v, -2.4, py, 1.15), counter, sliceAlpha, false);
    draw.quad(toFrame(v, px, -2.0, -0.9), toFrame(v, px, 2.0, -0.9), toFrame(v, px, 2.0, 1.15), toFrame(v, px, -2.0, 1.15), accent, sliceAlpha, false);

    // Glowing intersection curves carved along the two glass panes
    for (let i = 0; i < 40; i++) {
      const t0 = i / 40;
      const t1 = (i + 1) / 40;
      const sx0 = x0 + t0 * (x1 - x0);
      const sx1 = x0 + t1 * (x1 - x0);
      const sy0 = y0 + t0 * (y1 - y0);
      const sy1 = y0 + t1 * (y1 - y0);
      draw.ribbon(to3(sx0, y, 0.05), to3(sx1, y, 0.05), 3.0, 3.0, counter, step === 0 ? 0.45 : 0.22);
      draw.ribbon(to3(x, sy0, 0.05), to3(x, sy1, 0.05), 3.0, 3.0, accent, step === 0 ? 0.45 : 0.22);
    }

    // Steepest ascent & descent volumetric streams (step 5)
    if (step >= 4) {
      for (const [sign, col] of [[1, accent], [-1, counter]] as const) {
        const path = steepestPath(s, [x, y], sign, 0.07, 100);
        for (let i = 0; i < path.length - 1; i++) {
          draw.ribbon(to3(path[i][0], path[i][1], 0.07), to3(path[i + 1][0], path[i + 1][1], 0.07), 3.4, 3.4, col, 0.48);
        }
      }
    }

    const z0 = zAt(x, y) + 0.1;

    // Contour tangent line perpendicular to ∇f (steps 2+)
    if (step >= 2) {
      const [cx, cy] = contourDirection(s, x, y);
      draw.line(to3(x - cx * 0.85, y - cy * 0.85, 0.09), to3(x + cx * 0.85, y + cy * 0.85, 0.09), 1.8, ink, 0.85, true);
    }

    // Volumetric gradient beacon ∇f (steps 1+)
    if (step >= 1) {
      const [gx, gy] = s.grad(x, y);
      const gLen = Math.hypot(gx, gy);
      const scale = gLen > 1e-4 ? Math.min(1.25, gLen * 0.48) / gLen : 0;
      const pG = toW(x + gx * scale, y + gy * scale);
      drawArrow(draw, v, px, py, pG[0], pG[1], accent, 0.98, 4.2, z0);
    }

    // Draggable directional lantern u (steps 3+)
    if (step >= 3) {
      const u = unit(theta);
      const du = directionalDerivative(s, x, y, u);
      const pU = toW(x + u[0] * 1.0, y + u[1] * 1.0);
      const uCol = du >= 0 ? counter : [0.95, 0.42, 0.42] as const;
      drawCircle(draw, v, px, py, 0.82, ink, 0.2, 1.0, 40, z0, true);
      drawArrow(draw, v, px, py, pU[0], pU[1], uCol, 0.45 + 0.5 * Math.min(1, Math.abs(du) * 0.5), 3.4, z0);
      drawCircle(draw, v, pU[0], pU[1], 0.085, uCol, 0.96, 2.0, 20, z0);
    }

    drawCircle(draw, v, px, py, 0.11, ink, 0.98, 2.4, 24, z0 + 0.02);
  }
}
