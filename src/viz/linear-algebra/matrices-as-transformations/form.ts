/**
 * The light form for "matrices as transformations":
 * A 3D optical rail carrying 2×2 transverse lenses (A, and B in step 5) that
 * project a 2D two-class constellation onto a flat 2D screen (z = 0), with a
 * 1D neuron shadow strip along the bottom edge.
 *
 * Pure: no DOM and no three.js, so every geometric and radiometric invariant is
 * tested directly in form.test.ts.
 */
import type { Pose, Vec3 } from "@/features/field/camera";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame, Linear } from "@/features/field/types";
import { apply, det, identity, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { PER_CLASS, shadowHistogram, type Dataset } from "./data";
import { FLAT, type Order } from "./model";

/** Where the stage sits on screen, and how many CSS pixels one world unit spans. */
export interface StageView {
  cx: number;
  cy: number;
  unit: number;
  top: number;
  height: number;
}

export const SCREEN_W = 2.05;
export const SCREEN_H = 1.45;
export const STRIP_Y = -1.78;
export const STRIP_H = 0.24;
export const RAIL_Z_SOURCE = -2.15;
export const RAIL_Z_NEAR = -0.78;
export const RAIL_Z_FAR = -1.48;
export const VIEW_REACH = { x: 2.35, y: 2.2 };

export function viewFor(left: number, top: number, width: number, height: number): StageView {
  const unit = Math.max(10, Math.min(width / (2 * VIEW_REACH.x), height / (2 * VIEW_REACH.y)));
  return { cx: left + width / 2, cy: top + height * 0.46, unit, top, height };
}

/** World (x right, y up, z towards viewer) → form's CSS-pixel frame (y down). */
export const toFrame = (v: StageView, p: Vec3): Vec3 => [v.cx + p[0] * v.unit, v.cy - p[1] * v.unit, p[2] * v.unit];
export const fromFrame = (v: StageView, q: Vec3): Vec3 => [(q[0] - v.cx) / v.unit, (v.cy - q[1]) / v.unit, q[2] / v.unit];

export interface CameraAim {
  yaw: number;
  pitch: number;
  zoom: number;
}

export interface PinMarker {
  index: number;
  p: Vec2;
  t: Vec2;
}

export interface TensionLine {
  from: Vec2;
  to: Vec2;
}

export interface MatrixLightState {
  /** Primary lens matrix A. */
  a: Mat2;
  /** Second lens matrix B (used in composition step). */
  b: Mat2;
  /** Composition order: "off" shows A alone; "AB" applies B then A; "BA" applies A then B. */
  order: Order;
  /** Smooth 0..1 visual rail swap progress (0 = B near source / A near screen [AB], 1 = A near source / B near screen [BA]). */
  swapT: number;
  /** Effective displayed map (A, AB, or BA). */
  m: Mat2;
  data: Dataset;
  showStrip: boolean;
  showUnitSquare: boolean;
  showRail: boolean;
  pins: readonly PinMarker[];
  tension: TensionLine | null;
  camera: CameraAim;
}

export const Kind = {
  star: 0,
  source: 1,
} as const;
export type KindId = (typeof Kind)[keyof typeof Kind];

export interface MatrixLightLayout {
  count: number;
  kind: Uint8Array;
  index: Uint16Array;
  vary: Float32Array;
}

export const Source = { cloud: 0, sourcePlate: 1 } as const;

/**
 * Allocates photon slots strictly within `maxLessonBudget(capacity)` (≤ 65%)
 * so at least 35% of the observatory nebula remains alive on every device.
 */
export function buildMatrixLayout(capacity: number): MatrixLightLayout {
  const cap = maxLessonBudget(capacity);
  const nStars = 2 * PER_CLASS;
  const nSource = Math.min(240, Math.max(0, cap - nStars));
  const count = Math.min(cap, nStars + nSource);
  const kind = new Uint8Array(count);
  const index = new Uint16Array(count);
  const vary = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (i < nStars) {
      kind[i] = Kind.star;
      index[i] = i;
    } else {
      kind[i] = Kind.source;
      index[i] = Math.floor(((i - nStars) / Math.max(1, nSource)) * nStars);
    }
    vary[i] = ((i * 2654435761) >>> 0) / 4294967296;
  }
  return { count, kind, index, vary };
}

function drawLoop(draw: OpticsDraw, pts: readonly Vec3[], width: number, colour: Linear, alpha: number, dashed = false) {
  for (let i = 0; i < pts.length; i++) {
    draw.line(pts[i], pts[(i + 1) % pts.length], width, colour, alpha, dashed);
  }
}

function drawLensElement(
  draw: OpticsDraw,
  v: StageView,
  z: number,
  rx: number,
  ry: number,
  colour: Linear,
  rimAlpha: number,
  fillAlpha: number,
) {
  const segs = 24;
  const pts: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(toFrame(v, [Math.cos(a) * rx, Math.sin(a) * ry, z]));
  }
  drawLoop(draw, pts, 1.5, colour, rimAlpha);
  // Subtle interior glass diamond facets (2 quads)
  const p0 = toFrame(v, [-rx * 0.72, -ry * 0.72, z]);
  const p1 = toFrame(v, [rx * 0.72, -ry * 0.72, z]);
  const p2 = toFrame(v, [rx * 0.72, ry * 0.72, z]);
  const p3 = toFrame(v, [-rx * 0.72, ry * 0.72, z]);
  draw.quad(p0, p1, p2, p3, colour, fillAlpha, false);
  // Mount foot down to rail
  draw.line(toFrame(v, [0, -ry, z]), toFrame(v, [0, -1.28, z]), 1.2, colour, rimAlpha * 0.6);
}

const STRIP_BINS = 88;
const RAY_STRIDE = 10;

export class MatrixForm implements FieldForm {
  readonly count: number;
  readonly source: Uint8Array;
  readonly damping = 0.92;
  state: MatrixLightState;

  constructor(
    private layout: MatrixLightLayout,
    private view: () => StageView | null,
    initial: Pick<MatrixLightState, "data" | "camera">,
  ) {
    this.count = layout.count;
    this.source = new Uint8Array(layout.count);
    for (let i = 0; i < layout.count; i++) {
      this.source[i] = layout.kind[i] === Kind.source ? Source.sourcePlate : Source.cloud;
    }
    this.state = {
      a: identity,
      b: identity,
      order: "off",
      swapT: 0,
      m: identity,
      showStrip: false,
      showUnitSquare: false,
      showRail: false,
      pins: [],
      tension: null,
      ...initial,
    };
  }

  pose(): Pose | null {
    const view = this.view();
    if (!view) return null;
    return { pivotX: view.cx, pivotY: view.cy, ...this.state.camera };
  }

  write(frame: FormFrame): void {
    const { layout } = this;
    const { target, colour, size, alpha, free, palette } = frame;
    const view = this.view() ?? viewFor(0, 0, frame.width, frame.height);
    const { m, data, showRail } = this.state;
    const nData = data.points.length;
    const classCol: [Linear, Linear] = [palette.accent, palette.counter];

    // Constant per-photon linear intensity so surface brightness naturally
    // scales as 1/|det A| and complementary stars mix to pearl white.
    const starAlpha = 0.28;
    const starSize = Math.max(4.5, Math.min(9.5, view.unit * 0.055));

    for (let i = 0; i < layout.count; i++) {
      const kind = layout.kind[i] as KindId;
      const idx = layout.index[i];
      const o = i * 3;
      if (kind === Kind.star) {
        if (idx < nData) {
          const [wx, wy] = apply(m, data.points[idx]);
          const q = toFrame(view, [wx, wy, 0]);
          const c = classCol[data.labels[idx]];
          target[o] = q[0];
          target[o + 1] = q[1];
          target[o + 2] = q[2];
          colour[o] = c[0];
          colour[o + 1] = c[1];
          colour[o + 2] = c[2];
          size[i] = starSize;
          alpha[i] = starAlpha;
          free[i] = 0;
        } else {
          free[i] = 1;
        }
      } else {
        // Source constellation at the back of the 3D rail (only during composition step).
        const p = data.points[idx % nData];
        const q = toFrame(view, [p[0] * 0.55, p[1] * 0.55, RAIL_Z_SOURCE]);
        const c = classCol[data.labels[idx % nData]];
        target[o] = q[0];
        target[o + 1] = q[1];
        target[o + 2] = q[2];
        colour[o] = c[0];
        colour[o + 1] = c[1];
        colour[o + 2] = c[2];
        size[i] = starSize * 0.72;
        alpha[i] = 0.22;
        free[i] = showRail ? 0 : 1;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const view = this.view() ?? viewFor(0, 0, frame.width, frame.height);
    const { m, a, b, order, swapT, data, showStrip, showUnitSquare, showRail, pins, tension } = this.state;
    const { accent, counter, ink, muted, faint } = frame.palette;

    // 1. 2D Image Screen frame at z = 0
    const s0 = toFrame(view, [-SCREEN_W, -SCREEN_H, 0]);
    const s1 = toFrame(view, [SCREEN_W, -SCREEN_H, 0]);
    const s2 = toFrame(view, [SCREEN_W, SCREEN_H, 0]);
    const s3 = toFrame(view, [-SCREEN_W, SCREEN_H, 0]);
    draw.quad(s0, s1, s2, s3, faint, 0.025, false);
    drawLoop(draw, [s0, s1, s2, s3], 1.1, faint, 0.28);

    // Subtle origin cross on the screen
    draw.line(toFrame(view, [-0.1, 0, 0]), toFrame(view, [0.1, 0, 0]), 1.1, muted, 0.45);
    draw.line(toFrame(view, [0, -0.1, 0]), toFrame(view, [0, 0.1, 0]), 1.1, muted, 0.45);

    // Quiet transformed coordinate lattice (mist ribbons so shear/collapse reads immediately)
    for (let k = -2; k <= 2; k++) {
      const strong = k === 0;
      const inten = strong ? 0.14 : 0.055;
      const w = strong ? 2.2 : 1.4;
      const col = strong ? muted : accent;
      const pA = apply(m, [k, -1.6]);
      const pB = apply(m, [k, 1.6]);
      draw.ribbon(toFrame(view, [pA[0], pA[1], 0]), toFrame(view, [pB[0], pB[1], 0]), w, w, col, inten);
      const qA = apply(m, [-1.8, k]);
      const qB = apply(m, [1.8, k]);
      draw.ribbon(toFrame(view, [qA[0], qA[1], 0]), toFrame(view, [qB[0], qB[1], 0]), w, w, col, inten);
    }

    // Unit reference square [0, 1]² and its image under A (Step 3: area = |det A|)
    if (showUnitSquare) {
      const refPts: Vec3[] = [
        toFrame(view, [0, 0, 0]),
        toFrame(view, [1, 0, 0]),
        toFrame(view, [1, 1, 0]),
        toFrame(view, [0, 1, 0]),
      ];
      drawLoop(draw, refPts, 1.1, muted, 0.45, true);
      const corners: readonly Vec2[] = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      const imgPts: Vec3[] = corners.map((pt) => {
        const q = apply(m, pt);
        return toFrame(view, [q[0], q[1], 0]);
      });
      const col = det(m) < -FLAT ? counter : accent;
      drawLoop(draw, imgPts, 1.6, col, 0.72);
    }

    // 2. 3D Optical Rail & sliding lenses (Step 5: Order matters AB vs BA)
    if (showRail) {
      draw.line(toFrame(view, [-0.55, -1.28, RAIL_Z_SOURCE]), toFrame(view, [-0.55, -1.28, 0]), 1.2, faint, 0.38);
      draw.line(toFrame(view, [0.55, -1.28, RAIL_Z_SOURCE]), toFrame(view, [0.55, -1.28, 0]), 1.2, faint, 0.38);
      // Smoothly interpolate Z slots as lenses slide past each other:
      // swapT = 0 => B is at far (applied first), A is at near (applied second) => A·B
      // swapT = 1 => A is at far (applied first), B is at near (applied second) => B·A
      const zA = RAIL_Z_NEAR + (RAIL_Z_FAR - RAIL_Z_NEAR) * swapT;
      const zB = RAIL_Z_FAR + (RAIL_Z_NEAR - RAIL_Z_FAR) * swapT;
      drawLensElement(draw, view, zA, 0.88, 0.88, accent, 0.75, 0.06);
      drawLensElement(draw, view, zB, 0.82, 0.82, counter, 0.75, 0.06);

      // Mist beams tracing 4 corner rays: Source → First Lens → Second Lens → Screen
      const firstM = order === "BA" ? a : b;
      const zFirst = Math.min(zA, zB);
      const zSecond = Math.max(zA, zB);
      const sampleCorners: readonly Vec2[] = [
        [-0.7, 0.55],
        [0.7, 0.55],
        [0.7, -0.55],
        [-0.7, -0.55],
      ];
      for (let i = 0; i < sampleCorners.length; i++) {
        const p = sampleCorners[i];
        const col = i < 2 ? accent : counter;
        const pSrc = toFrame(view, [p[0] * 0.55, p[1] * 0.55, RAIL_Z_SOURCE]);
        const mid = apply(firstM, p);
        const p1 = toFrame(view, [p[0] * 0.65, p[1] * 0.65, zFirst]);
        const p2 = toFrame(view, [mid[0] * 0.72, mid[1] * 0.72, zSecond]);
        const end = apply(m, p);
        const pOut = toFrame(view, [end[0], end[1], 0]);
        draw.ribbon(pSrc, p1, 3.0, 3.0, col, 0.14);
        draw.ribbon(p1, p2, 3.0, 3.0, col, 0.18);
        draw.ribbon(p2, pOut, 3.0, 3.5, col, 0.22);
      }
    }

    // 3. 1D Neuron Shadow Strip (Steps 2, 4, 6)
    if (showStrip) {
      const yTop = STRIP_Y + STRIP_H * 0.5;
      const yBot = STRIP_Y - STRIP_H * 0.5;
      const b0 = toFrame(view, [-SCREEN_W, yBot, 0]);
      const b1 = toFrame(view, [SCREEN_W, yBot, 0]);
      const b2 = toFrame(view, [SCREEN_W, yTop, 0]);
      const b3 = toFrame(view, [-SCREEN_W, yTop, 0]);
      draw.quad(b0, b1, b2, b3, faint, 0.03, false);
      drawLoop(draw, [b0, b1, b2, b3], 1.1, faint, 0.35);

      // Dashed wall x′ = 0 across the strip
      draw.line(toFrame(view, [0, yBot - 0.14, 0]), toFrame(view, [0, yTop + 0.14, 0]), 1.3, muted, 0.7, true);

      // Faint vertical shadow rays from representative stars straight down onto the strip
      for (let i = 0; i < data.points.length; i += RAY_STRIDE) {
        const [wx, wy] = apply(m, data.points[i]);
        if (Math.abs(wx) > SCREEN_W) continue;
        const col = data.labels[i] === 0 ? accent : counter;
        draw.ribbon(toFrame(view, [wx, wy, 0]), toFrame(view, [wx, yTop, 0]), 1.6, 1.6, col, 0.035);
      }

      // Linear HDR additive histogram bins: pure cyan + pure coral → pearl white!
      const { cyan, coral } = shadowHistogram(m, data, STRIP_BINS, -SCREEN_W, SCREEN_W);
      const binW = (2 * SCREEN_W) / STRIP_BINS;
      const norm = (PER_CLASS / STRIP_BINS) * 1.35;
      for (let k = 0; k < STRIP_BINS; k++) {
        const l = k > 0 ? k - 1 : k;
        const r = k < STRIP_BINS - 1 ? k + 1 : k;
        const cVal = (cyan[l] + 2 * cyan[k] + cyan[r]) / (4 * norm);
        const oVal = (coral[l] + 2 * coral[k] + coral[r]) / (4 * norm);
        if (cVal < 0.01 && oVal < 0.01) continue;
        const x0 = -SCREEN_W + k * binW;
        const x1 = x0 + binW;
        const q0 = toFrame(view, [x0, yBot + 0.02, 0]);
        const q1 = toFrame(view, [x1, yBot + 0.02, 0]);
        const q2 = toFrame(view, [x1, yTop - 0.02, 0]);
        const q3 = toFrame(view, [x0, yTop - 0.02, 0]);
        if (cVal >= 0.01) draw.quad(q0, q1, q2, q3, accent, Math.min(2.4, cVal * 0.95), true);
        if (oVal >= 0.01) draw.quad(q0, q1, q2, q3, counter, Math.min(2.4, oVal * 0.95), true);
      }
    }

    // 4. Pinned star reticles & tension filament (Pull affordances)
    for (const pin of pins) {
      const [wx, wy] = apply(m, pin.p);
      const r = 0.095;
      const ring: Vec3[] = [];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ring.push(toFrame(view, [wx + Math.cos(ang) * r, wy + Math.sin(ang) * r, 0]));
      }
      drawLoop(draw, ring, 1.5, ink, 0.85);
    }
    if (tension) {
      draw.line(
        toFrame(view, [tension.from[0], tension.from[1], 0]),
        toFrame(view, [tension.to[0], tension.to[1], 0]),
        1.4,
        ink,
        0.75,
        true,
      );
    }
  }
}
