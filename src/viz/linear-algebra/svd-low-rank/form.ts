/**
 * Light form for "SVD and low rank":
 * - Steps 1–2: A marked two-colour star ring passing through Vᵀ (turn onto axes),
 *   Σ (axis-aligned stretch σ₁, σ₂), and U (final turn/reflection).
 * - Steps 3–4: Crossed-slit rank-1 projectors carving the procedural observatory
 *   night scene onto a quenching plate, with singular-value lamp spectrum below!
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawPolyline, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import { mapAtStage, reconstruct, stagesOf, type Svd } from "./model";

export interface SvdLightState {
  step: number;
  a: Mat2;
  stage: number; // 0..3
  rank: number;
  decomp: Svd;
}

const MAX_PHOTONS = 2400;

export class SvdLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.92;
  state: SvdLightState;
  private reconBuf: Float64Array<ArrayBuffer>;
  private lastRank = -1;

  constructor(capacity: number, private view: () => StageView | null, initial: SvdLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
    this.reconBuf = new Float64Array(initial.decomp.rows * initial.decomp.cols);
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return this.state.step <= 1
      ? { pivotX: v.cx, pivotY: v.cy, yaw: -0.34, pitch: 0.16, zoom: 0.96 }
      : { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.06, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { step, a, stage, rank, decomp } = this.state;
    const { accent, counter, ink } = frame.palette;

    if (step <= 1) {
      // Geometry: starred ring transformed by stage s ∈ [0, 3]
      const st = stagesOf(a);
      const m = mapAtStage(st, step === 1 ? 3 : stage);
      const nRing = Math.min(480, this.count);
      for (let i = 0; i < this.count; i++) {
        const o = i * 3;
        if (i >= nRing) {
          frame.free[i] = 1;
          continue;
        }
        const ang = (i / nRing) * Math.PI * 2;
        const p = apply(m, [Math.cos(ang), Math.sin(ang)]);
        const q = toFrame(v, p[0], p[1]);
        // Two-colour asymmetric halves make Vᵀ rotation of a circle unmistakably visible!
        const col = Math.sin(ang - st.thetaV) >= 0 ? accent : counter;
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[i] = 5.2;
        frame.alpha[i] = 0.34;
        frame.free[i] = 0;
      }
      return;
    }

    // Steps 3–4: Quenched rank-k observatory reconstruction rendered as glowing pixel-photons!
    if (this.lastRank !== rank) {
      reconstruct(decomp, rank, this.reconBuf);
      this.lastRank = rank;
    }
    const { rows, cols } = decomp;
    const totalPx = rows * cols;
    const stride = Math.max(1, Math.ceil(totalPx / this.count));
    const pxW = 2.8 / cols;
    const pxH = 2.1 / rows;
    let slot = 0;
    for (let idx = 0; idx < totalPx && slot < this.count; idx += stride, slot++) {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      // Quenching: negative rank-k contributions subtract brightness cleanly (clamped ≥ 0).
      const val = Math.max(0, Math.min(1.2, this.reconBuf[idx]));
      const x = -1.4 + (c + 0.5) * pxW;
      const y = 1.25 - (r + 0.5) * pxH;
      const q = toFrame(v, x, y);
      const o = slot * 3;
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      // Warm moon/star highlights in ink, sky/observatory in cyan
      const hi = Math.max(0, (val - 0.65) / 0.35);
      frame.colour[o] = accent[0] + (ink[0] - accent[0]) * hi;
      frame.colour[o + 1] = accent[1] + (ink[1] - accent[1]) * hi;
      frame.colour[o + 2] = accent[2] + (ink[2] - accent[2]) * hi;
      frame.size[slot] = Math.max(5.5, v.unit * pxW * 1.45);
      frame.alpha[slot] = Math.max(0.03, val * 0.65);
      frame.free[slot] = 0;
    }
    for (let i = slot; i < this.count; i++) frame.free[i] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { step, a, stage, rank, decomp } = this.state;
    const { accent, counter, ink, muted, faint } = frame.palette;

    if (step <= 1) {
      // 3D 3-station SVD optical rail: source (z = -1.65) -> Vᵀ (-1.1) -> Σ (-0.55) -> U (0)
      draw.line(toFrame(v, 0, -1.25, -1.75), toFrame(v, 0, -1.25, 0.1), 1.6, muted, 0.45);
      const st = stagesOf(a);
      const activeStage = step === 1 ? 3 : stage;
      const zStations = [-1.65, -1.1, -0.55, 0];
      for (let k = 0; k < 4; k++) {
        const z = zStations[k];
        const mk = mapAtStage(st, k);
        const lit = k <= activeStage + 0.05;
        const ptsK = Array.from({ length: 48 }, (_, i) => {
          const ang = (i / 48) * Math.PI * 2;
          const p = apply(mk, [Math.cos(ang), Math.sin(ang)]);
          return toFrame(v, p[0], p[1], z);
        });
        drawPolyline(draw, ptsK, k === 3 ? 1.6 : 1.1, lit ? (k === 2 ? accent : counter) : faint, lit ? 0.52 : 0.16, true, k === 0);
        // Subtle translucent glass lens rim at Vᵀ, Σ, U
        if (k > 0) {
          draw.quad(
            toFrame(v, -1.25, -1.1, z),
            toFrame(v, 1.25, -1.1, z),
            toFrame(v, 1.25, 1.1, z),
            toFrame(v, -1.25, 1.1, z),
            lit ? counter : faint,
            lit ? 0.025 : 0.008,
            false,
          );
        }
      }
      // Volumetric ray beams threading the singular axes through all 3 lenses!
      const v1 = [Math.cos(st.thetaV), Math.sin(st.thetaV)] as const;
      const v2 = [-Math.sin(st.thetaV), Math.cos(st.thetaV)] as const;
      for (const [vec, col] of [[v1, accent], [v2, counter]] as const) {
        for (let k = 0; k < 3; k++) {
          const pA = apply(mapAtStage(st, k), vec);
          const pB = apply(mapAtStage(st, k + 1), vec);
          draw.ribbon(toFrame(v, pA[0], pA[1], zStations[k]), toFrame(v, pB[0], pB[1], zStations[k + 1]), 3.5, 3.5, col, k < activeStage ? 0.42 : 0.1);
        }
      }
      const m = mapAtStage(st, activeStage);
      const p1 = apply(m, v1);
      const p2 = apply(m, v2);
      const zCur = -1.65 + (activeStage / 3) * 1.65;
      drawArrow(draw, v, 0, 0, p1[0], p1[1], accent, 0.9, 4.5, zCur);
      drawArrow(draw, v, 0, 0, p2[0], p2[1], counter, 0.9, 4.5, zCur);
      drawCircle(draw, v, p1[0], p1[1], 0.09, ink, 0.95, 1.8, 18, zCur);
      drawCircle(draw, v, p2[0], p2[1], 0.09, ink, 0.95, 1.8, 18, zCur);
      return;
    }

    // Steps 3–4: Plate frame + Singular-value projector lamp bank along the bottom!
    drawRectFrame(draw, v, -1.45, -0.9, 1.45, 1.3, faint, 0.35, 0.02);
    const maxLamps = Math.min(20, decomp.sigma.length);
    const s0 = decomp.sigma[0] || 1;
    const yBase = -1.52;
    for (let k = 0; k < maxLamps; k++) {
      const x = -1.4 + (k / (maxLamps - 1)) * 2.8;
      const h = (decomp.sigma[k] / s0) * 0.48;
      const on = k < rank;
      draw.ribbon(toFrame(v, x, yBase), toFrame(v, x, yBase + Math.max(0.03, h)), 5.0, 5.0, on ? accent : faint, on ? 0.7 : 0.14);
    }
    // Aperture divider showing current rank k
    const cutX = -1.4 + ((Math.min(rank, maxLamps) - 0.5) / (maxLamps - 1)) * 2.8;
    draw.line(toFrame(v, cutX, yBase - 0.08), toFrame(v, cutX, yBase + 0.55), 1.6, ink, 0.85, true);
  }
}
