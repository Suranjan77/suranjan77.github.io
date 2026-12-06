/**
 * Pilot-grade 3D light instrument for "Jacobians":
 * Left: Warped caustic glass field floating in open darkness (photons bunch
 * naturally where |det J| shrinks).
 * Right: Floating 3D glass magnifying loupe linked by optical projection rays
 * from the tiny ε-square, magnifying the exact curved image (amber ribbon)
 * against the dashed linear Jacobian parallelogram J(p)·δ and its columns.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawCurve2D, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { apply, det } from "@/viz/kit/math/mat2";
import { maps, squareBoundary, type MapId, type Vec } from "./model";

export interface JacobiansLightState {
  mapId: MapId;
  p: Vec;
  eps: number;
}

const MAX_PHOTONS = 1350;

export class JacobiansLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: JacobiansLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: JacobiansLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.15, pitch: 0.14, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.2);
    const { mapId, p } = this.state;
    const m = maps[mapId];
    const { accent, counter, ink } = frame.palette;

    const side = Math.floor(Math.sqrt(this.count));
    const nGrid = side * side;
    const toLeft = (ox: number, oy: number): [number, number] => [
      -1.85 + Math.max(-1.55, Math.min(1.55, (ox / m.output) * 1.38)),
      Math.max(-1.6, Math.min(1.6, (oy / m.output) * 1.38)),
    ];

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= nGrid) { frame.free[i] = 1; continue; }
      const r = Math.floor(i / side);
      const c = i % side;
      const ix = -m.input + (c / (side - 1)) * 2 * m.input;
      const iy = -m.input + (r / (side - 1)) * 2 * m.input;
      const [ox, oy] = m.F(ix, iy);
      const [wx, wy] = toLeft(ox, oy);
      const dj = det(m.J(ix, iy));
      const near = Math.exp(-((ix - p[0]) ** 2 + (iy - p[1]) ** 2) / 0.28);
      const q = toFrame(v, wx, wy, -0.15 + 0.18 * near);
      const col = dj >= 0 ? counter : accent;

      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0] * (1 - 0.4 * near) + ink[0] * (0.4 * near);
      frame.colour[o + 1] = col[1] * (1 - 0.4 * near) + ink[1] * (0.4 * near);
      frame.colour[o + 2] = col[2] * (1 - 0.4 * near) + ink[2] * (0.4 * near);
      frame.size[i] = 2.6 + 2.2 * near;
      frame.alpha[i] = 0.18 + 0.38 * near;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.8, 2.2);
    const { mapId, p, eps } = this.state;
    const m = maps[mapId];
    const { accent, counter, ink, faint } = frame.palette;

    const toLeft = (ox: number, oy: number): [number, number] => [
      -1.85 + Math.max(-1.55, Math.min(1.55, (ox / m.output) * 1.38)),
      Math.max(-1.6, Math.min(1.6, (oy / m.output) * 1.38)),
    ];

    // Image of the ε-square glowing on the warped caustic plane
    const sq = squareBoundary(p, eps, 12);
    const imgPts = sq.map(([sx, sy]) => {
      const [ox, oy] = m.F(sx, sy);
      return toLeft(ox, oy);
    });
    imgPts.push(imgPts[0]);
    drawCurve2D(draw, v, imgPts, accent, 0.94, 2.2, false, false, 0.02);
    const [fpX, fpY] = m.F(p[0], p[1]);
    const cLeft = toLeft(fpX, fpY);
    drawCircle(draw, v, cLeft[0], cLeft[1], 0.09, ink, 0.98, 2.2, 20, 0.04);

    // Floating 3D glass magnifying loupe at (1.85, 0, +0.25) linked by optical rays!
    const lx = 1.85;
    const ly = 0;
    const lz = 0.25;
    const lr = 1.48;
    draw.line(toFrame(v, cLeft[0], cLeft[1], 0.04), toFrame(v, lx - lr * 0.65, ly + lr * 0.72, lz), 1.1, faint, 0.28, true);
    draw.line(toFrame(v, cLeft[0], cLeft[1], 0.04), toFrame(v, lx - lr * 0.65, ly - lr * 0.72, lz), 1.1, faint, 0.28, true);
    draw.quad(
      toFrame(v, lx - lr * 0.72, ly - lr * 0.72, lz),
      toFrame(v, lx + lr * 0.72, ly - lr * 0.72, lz),
      toFrame(v, lx + lr * 0.72, ly + lr * 0.72, lz),
      toFrame(v, lx - lr * 0.72, ly + lr * 0.72, lz),
      counter,
      0.032,
      false,
    );
    drawCircle(draw, v, lx, ly, lr, ink, 0.45, 1.8, 60, lz);

    const J = m.J(p[0], p[1]);
    const c1 = apply(J, [1, 0]);
    const c2 = apply(J, [0, 1]);
    const maxCol = Math.max(0.22, Math.hypot(c1[0], c1[1]), Math.hypot(c2[0], c2[1]));
    const zoomScale = 0.9 / (eps * maxCol);
    const toLoupe = (ox: number, oy: number): [number, number] => [
      lx + (ox - fpX) * zoomScale,
      ly + (oy - fpY) * zoomScale,
    ];

    // Exact curved image inside the loupe (volumetric amber ribbon)
    const exactLoupe = sq.map(([sx, sy]) => {
      const [ox, oy] = m.F(sx, sy);
      return toLoupe(ox, oy);
    });
    exactLoupe.push(exactLoupe[0]);
    drawCurve2D(draw, v, exactLoupe, accent, 0.96, 2.3, false, false, lz + 0.02);
    for (let i = 0; i < exactLoupe.length - 2; i += 2) {
      draw.ribbon(toFrame(v, exactLoupe[i][0], exactLoupe[i][1], lz + 0.01), toFrame(v, exactLoupe[i + 2][0], exactLoupe[i + 2][1], lz + 0.01), 4.5, 4.5, accent, 0.22);
    }

    // Dashed linear Jacobian parallelogram J(p)·δ
    const corners: Vec[] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]];
    const linLoupe = corners.map(([dx, dy]) => {
      const [jx, jy] = apply(J, [dx * eps, dy * eps]);
      return toLoupe(fpX + jx, fpY + jy);
    });
    for (let i = 0; i < 4; i++) {
      draw.line(toFrame(v, linLoupe[i][0], linLoupe[i][1], lz + 0.04), toFrame(v, linLoupe[i + 1][0], linLoupe[i + 1][1], lz + 0.04), 1.9, ink, 0.88, true);
    }

    // J's two column arrows
    const e1 = toLoupe(fpX + c1[0] * eps * 0.5, fpY + c1[1] * eps * 0.5);
    const e2 = toLoupe(fpX + c2[0] * eps * 0.5, fpY + c2[1] * eps * 0.5);
    drawArrow(draw, v, lx, ly, e1[0], e1[1], counter, 0.96, 3.2, lz + 0.05);
    drawArrow(draw, v, lx, ly, e2[0], e2[1], counter, 0.96, 3.2, lz + 0.05);
    drawCircle(draw, v, lx, ly, 0.065, ink, 0.96, 1.8, 16, lz + 0.06);
  }
}
