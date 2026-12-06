/**
 * Light form for "eigenvectors":
 * - Steps 1–3: Polar lighthouse spoke `v` overlaid with its transformed ray `Av`
 *   on one shared screen; wherever `Av` aligns with `v` (or shoots antiparallel
 *   in coral for λ < 0), spoke and ray superpose and flare!
 * - Step 4: Fox–Li laser cavity bouncing a flood of rays repeatedly through A
 *   with gain normalisation until energy locks onto the dominant eigenvector.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawCross, drawPolyline, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame, Linear } from "@/features/field/types";
import { apply, eig2, type Mat2 } from "@/viz/kit/math/mat2";
import { alignment, direction, powerIteration, sweep } from "./model";

export interface EigenLightState {
  m: Mat2;
  theta: number;
  step: number;
  passes: number;
}

const MAX_PHOTONS = 640;

export class EigenLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: EigenLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: EigenLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return this.state.step === 3
      ? { pivotX: v.cx, pivotY: v.cy, yaw: -0.32, pitch: 0.2, zoom: 0.96 }
      : { pivotX: v.cx, pivotY: v.cy, yaw: -0.16, pitch: 0.16, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { m, step, passes } = this.state;
    const { accent, counter, ink } = frame.palette;

    if (step === 3) {
      // Fox–Li laser cavity: 640 photons start round the circle and bounce `passes` times through A / |Av|!
      for (let i = 0; i < this.count; i++) {
        const ang0 = (i / this.count) * Math.PI * 2;
        const seq = powerIteration(m, direction(ang0), passes);
        const cur = seq[seq.length - 1].v;
        const r = 0.35 + ((i * 7919) % 100) / 100 * 1.15;
        const q = toFrame(v, cur[0] * r, cur[1] * r);
        const o = i * 3;
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = accent[0]; frame.colour[o + 1] = accent[1]; frame.colour[o + 2] = accent[2];
        frame.size[i] = 5.5;
        frame.alpha[i] = 0.25;
        frame.free[i] = 0;
      }
      return;
    }

    // Steps 1–3: Photons form the transformed ellipse A(S¹) and flare near eigen-directions!
    for (let i = 0; i < this.count; i++) {
      const ang = (i / this.count) * Math.PI * 2;
      const u = direction(ang);
      const av = apply(m, u);
      const al = alignment(m, u);
      const flare = Number.isFinite(al) ? Math.pow(Math.max(0, Math.abs(al) - 0.92) / 0.08, 2) : 0;
      const col: Linear = al < -0.92 ? counter : flare > 0.3 ? ink : accent;
      const q = toFrame(v, av[0], av[1]);
      const o = i * 3;
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 4.2 + 5.5 * flare;
      frame.alpha[i] = 0.22 + 0.75 * flare;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { m, theta, step, passes } = this.state;
    const { accent, counter, ink, muted, faint } = frame.palette;

    drawCross(draw, v, 0, 0, 0.08, faint, 0.5);
    drawCircle(draw, v, 0, 0, 1, faint, 0.3, 1.1, 56, 0, true);

    if (step === 3) {
      // 3D Fox–Li laser cavity: twin glass mirror rings at z = -0.55 and z = +0.55 with bouncing resonant beams!
      drawCircle(draw, v, 0, 0, 1.62, muted, 0.55, 1.8, 64, 0.55);
      drawCircle(draw, v, 0, 0, 1.62, muted, 0.42, 1.4, 64, -0.55);
      for (let mIdx = 0; mIdx < 8; mIdx++) {
        const a = (mIdx / 8) * Math.PI * 2;
        draw.line(toFrame(v, Math.cos(a) * 1.62, Math.sin(a) * 1.62, -0.55), toFrame(v, Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0.55), 1.0, faint, 0.22);
      }
      const seq = powerIteration(m, direction(theta), passes);
      for (let k = 0; k < seq.length; k++) {
        const it = seq[k];
        const age = (k + 1) / seq.length;
        const zA = -0.5 + ((k % 2) === 0 ? 0 : 1.0);
        const zB = -zA;
        draw.ribbon(
          toFrame(v, -it.v[0] * 1.55, -it.v[1] * 1.55, zA),
          toFrame(v, it.v[0] * 1.55, it.v[1] * 1.55, zB),
          2.5 + 6.5 * age,
          2.5 + 6.5 * age,
          accent,
          0.1 + 0.65 * age * age,
        );
      }
      return;
    }

    // Transformed ellipse outline + subtle displacement spokes
    const spokes = sweep(m, 48);
    const ellPts = spokes.map((s) => toFrame(v, s.av[0], s.av[1]));
    drawPolyline(draw, ellPts, 1.2, accent, 0.45, true);
    for (const s of spokes) {
      const absAl = Number.isFinite(s.alignment) ? Math.abs(s.alignment) : 0;
      const isEigen = absAl > 0.985;
      const col = s.alignment < -0.985 ? counter : accent;
      draw.ribbon(
        toFrame(v, s.v[0], s.v[1]),
        toFrame(v, s.av[0], s.av[1]),
        isEigen ? 4.5 : 1.4,
        isEigen ? 4.5 : 1.4,
        col,
        isEigen ? 0.55 : 0.05,
      );
    }

    // Show exact eigenlines on Step 3
    if (step === 2) {
      const e = eig2(m);
      if (e.kind === "real") {
        for (let k = 0; k < 2; k++) {
          const ev = e.vectors[k];
          const lam = e.values[k];
          const col = lam < 0 ? counter : accent;
          draw.line(toFrame(v, -ev[0] * 2.1, -ev[1] * 2.1), toFrame(v, ev[0] * 2.1, ev[1] * 2.1), 1.3, col, 0.55, true);
          drawArrow(draw, v, 0, 0, ev[0] * lam, ev[1] * lam, col, 0.8, 4.0);
        }
      }
    }

    // Active lighthouse spoke v (white) and its lens output Av (cyan/coral)
    const u = direction(theta);
    const av = apply(m, u);
    const al = alignment(m, u);
    const aligned = Number.isFinite(al) && Math.abs(al) > 0.985;
    const outCol = al < -0.5 ? counter : accent;
    drawArrow(draw, v, 0, 0, u[0], u[1], ink, aligned ? 1.1 : 0.65, aligned ? 4.5 : 2.8);
    drawArrow(draw, v, 0, 0, av[0], av[1], outCol, aligned ? 1.25 : 0.72, aligned ? 5.5 : 3.4);
    drawCircle(draw, v, u[0], u[1], 0.09, ink, 0.9, 1.5, 18);
  }
}
