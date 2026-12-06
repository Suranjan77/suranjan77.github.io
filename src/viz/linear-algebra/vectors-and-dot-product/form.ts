/**
 * Light form for "vectors and dot-product similarity":
 * A collimated beam of direction & power `a` shines onto a tilting two-sided
 * solar vane of normal & width `b`. Caught light is |a||b| cos θ = a·b (cyan
 * on the front face, edge-on dark at 90°, coral on the back face). On step 4,
 * a query lamp sweeps over an arc of word vanes.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawCross, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame, Linear } from "@/features/field/types";
import type { Vec2 } from "@/viz/kit/math/vec";
import { analysePair, words } from "./model";

export interface VectorsLightState {
  a: Vec2;
  b: Vec2;
  step: number;
  normalise: boolean;
}

const MAX_PHOTONS = 700;

export class VectorsLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.92;
  state: VectorsLightState;
  private seeds: Float32Array;

  constructor(capacity: number, private view: () => StageView | null, initial: VectorsLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
    this.seeds = new Float32Array(this.count * 2);
    for (let i = 0; i < this.count; i++) {
      this.seeds[i * 2] = ((i * 2654435761) >>> 0) / 4294967296;
      this.seeds[i * 2 + 1] = (((i + 17) * 2246822519) >>> 0) / 4294967296;
    }
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return this.state.step === 3
      ? { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.14, zoom: 1 }
      : { pivotX: v.cx, pivotY: v.cy, yaw: -0.22, pitch: 0.16, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { a, b, step, normalise } = this.state;
    const { accent, counter, ink } = frame.palette;
    const aUse: Vec2 = normalise ? unit2(a) : a;
    const bUse: Vec2 = normalise ? unit2(b) : b;
    const info = analysePair(aUse, bUse);

    if (step === 3) {
      // Step 4: Ranking — photons gather onto each word vane in proportion to max(0, cos θ).
      const qa = unit2(a);
      const perWord = Math.floor(this.count / words.length);
      for (let i = 0; i < this.count; i++) {
        const wIdx = Math.min(words.length - 1, Math.floor(i / perWord));
        const w = words[wIdx];
        const uw = unit2(w.vector);
        const c = qa[0] * uw[0] + qa[1] * uw[1];
        const o = i * 3;
        const s0 = this.seeds[i * 2];
        const s1 = this.seeds[i * 2 + 1];
        const spread = 0.09 + 0.14 * (1 - Math.abs(c));
        const ang = s0 * Math.PI * 2;
        const rad = Math.sqrt(s1) * spread;
        const q = toFrame(v, w.vector[0] + Math.cos(ang) * rad, w.vector[1] + Math.sin(ang) * rad, 0);
        const col: Linear = c >= 0 ? accent : counter;
        frame.target[o] = q[0];
        frame.target[o + 1] = q[1];
        frame.target[o + 2] = q[2];
        frame.colour[o] = col[0];
        frame.colour[o + 1] = col[1];
        frame.colour[o + 2] = col[2];
        frame.size[i] = 4.5 + 4.5 * Math.max(0, Math.abs(c));
        frame.alpha[i] = 0.08 + 0.42 * Math.max(0, Math.abs(c));
        frame.free[i] = 0;
      }
      return;
    }

    // Steps 1–3: Photons stream in the collimated beam along `a` and spark on the solar vane `b`.
    const aLen = Math.hypot(aUse[0], aUse[1]) || 1;
    const bLen = Math.hypot(bUse[0], bUse[1]) || 1;
    const ax = aUse[0] / aLen;
    const ay = aUse[1] / aLen;
    const bx = bUse[0] / bLen;
    const by = bUse[1] / bLen;
    // Vane lies perpendicular to its normal b: tangent (-by, bx), half-width 0.45 * bLen
    const vx = -by;
    const vy = bx;
    const halfVane = Math.min(1.15, 0.45 * bLen);
    const hitCol: Linear = info.dot >= 0 ? accent : counter;
    const caught = Math.abs(info.dot);

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const s0 = this.seeds[i * 2];
      const s1 = this.seeds[i * 2 + 1];
      if (i < this.count * 0.55) {
        // Photons shimmering along the caught surface of the vane
        const u = (s0 * 2 - 1) * halfVane;
        const side = info.dot >= 0 ? 0.04 : -0.04;
        const jitter = (s1 - 0.5) * 0.07;
        const q = toFrame(v, vx * u + bx * (side + jitter), vy * u + by * (side + jitter), 0);
        frame.target[o] = q[0];
        frame.target[o + 1] = q[1];
        frame.target[o + 2] = q[2];
        frame.colour[o] = hitCol[0];
        frame.colour[o + 1] = hitCol[1];
        frame.colour[o + 2] = hitCol[2];
        frame.size[i] = 5.2;
        frame.alpha[i] = Math.min(0.75, 0.05 + caught * 0.22);
        frame.free[i] = caught < 0.02 ? 1 : 0;
      } else {
        // Travelling photons in the collimated lamp beam arriving from `a`
        const phase = (s0 + frame.time * 0.35) % 1;
        const lateral = (s1 * 2 - 1) * halfVane * 0.9;
        const px = -ay;
        const py = ax;
        const dist = 0.15 + (1 - phase) * Math.max(0.9, aLen);
        const q = toFrame(v, ax * dist + px * lateral, ay * dist + py * lateral, 0);
        frame.target[o] = q[0];
        frame.target[o + 1] = q[1];
        frame.target[o + 2] = q[2];
        frame.colour[o] = ink[0];
        frame.colour[o + 1] = ink[1];
        frame.colour[o + 2] = ink[2];
        frame.size[i] = 3.5;
        frame.alpha[i] = Math.min(0.4, 0.08 + aLen * 0.12);
        frame.free[i] = 0;
      }
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 2.5, 2.1);
    const { a, b, step, normalise } = this.state;
    const { accent, counter, ink, muted, faint } = frame.palette;
    const aUse: Vec2 = normalise ? unit2(a) : a;
    const bUse: Vec2 = normalise ? unit2(b) : b;

    drawCross(draw, v, 0, 0, 0.08, faint, 0.5);
    drawCircle(draw, v, 0, 0, 1, faint, 0.22, 1.0, 48, 0, true);

    if (step === 3) {
      // Query lamp beam sweeping across word vanes
      const qa = unit2(a);
      drawArrow(draw, v, 0, 0, qa[0] * 1.6, qa[1] * 1.6, ink, 0.75, 4.0);
      for (const w of words) {
        const uw = unit2(w.vector);
        const c = qa[0] * uw[0] + qa[1] * uw[1];
        const col = c >= 0 ? accent : counter;
        draw.ribbon(toFrame(v, 0, 0), toFrame(v, w.vector[0], w.vector[1]), 2.5, 2.5, col, Math.max(0.04, Math.abs(c) * 0.45));
        drawCircle(draw, v, w.vector[0], w.vector[1], 0.075, col, 0.35 + 0.65 * Math.max(0, c), 1.4, 18);
      }
      return;
    }

    const info = analysePair(aUse, bUse);
    const bLen = Math.hypot(bUse[0], bUse[1]) || 1;
    const bx = bUse[0] / bLen;
    const by = bUse[1] / bLen;
    const vx = -by;
    const vy = bx;
    const halfVane = Math.min(1.15, 0.45 * bLen);
    const hitCol = info.dot >= 0 ? accent : counter;

    // 3D translucent glass solar paddle extruded along z ∈ [-0.38, +0.38]
    const off = 0.025;
    const caughtCos = Math.abs(info.cosine || 0);
    draw.quad(
      toFrame(v, -vx * halfVane, -vy * halfVane, -0.38),
      toFrame(v, vx * halfVane, vy * halfVane, -0.38),
      toFrame(v, vx * halfVane, vy * halfVane, 0.38),
      toFrame(v, -vx * halfVane, -vy * halfVane, 0.38),
      hitCol,
      0.04 + 0.16 * caughtCos,
      true,
    );
    draw.line(toFrame(v, -vx * halfVane, -vy * halfVane, -0.38), toFrame(v, -vx * halfVane, -vy * halfVane, 0.38), 1.3, hitCol, 0.55);
    draw.line(toFrame(v, vx * halfVane, vy * halfVane, -0.38), toFrame(v, vx * halfVane, vy * halfVane, 0.38), 1.3, hitCol, 0.55);
    draw.line(
      toFrame(v, -vx * halfVane + bx * off, -vy * halfVane + by * off, 0.38),
      toFrame(v, vx * halfVane + bx * off, vy * halfVane + by * off, 0.38),
      3.0,
      accent,
      info.dot >= 0 ? 0.92 : 0.25,
    );
    draw.line(
      toFrame(v, -vx * halfVane - bx * off, -vy * halfVane - by * off, -0.38),
      toFrame(v, vx * halfVane - bx * off, vy * halfVane - by * off, -0.38),
      3.0,
      counter,
      info.dot < 0 ? 0.92 : 0.25,
    );

    // Collimated mist rays parallel to `a` hitting the 3D paddle
    const aLen = Math.hypot(aUse[0], aUse[1]) || 1;
    const ax = aUse[0] / aLen;
    const ay = aUse[1] / aLen;
    for (let k = -3; k <= 3; k++) {
      const u = (k / 3) * halfVane * 0.85;
      const zRay = (k / 3) * 0.26;
      const hx = vx * u;
      const hy = vy * u;
      draw.ribbon(
        toFrame(v, hx + ax * Math.max(1.1, aLen), hy + ay * Math.max(1.1, aLen), zRay),
        toFrame(v, hx, hy, zRay),
        3.2,
        3.2,
        hitCol,
        0.05 + 0.22 * caughtCos,
      );
    }

    // Vector arrows a (lamp) and b (vane normal)
    drawArrow(draw, v, 0, 0, aUse[0], aUse[1], ink, 0.72, 3.5);
    drawArrow(draw, v, 0, 0, bUse[0], bUse[1], accent, 0.65, 3.2);
    drawCircle(draw, v, aUse[0], aUse[1], 0.09, ink, 0.85, 1.4, 18);
    drawCircle(draw, v, bUse[0], bUse[1], 0.09, accent, 0.85, 1.4, 18);

    // Step 2: Shadow / projection of a onto b's line
    if (step >= 1) {
      draw.line(toFrame(v, -bx * 2.1, -by * 2.1), toFrame(v, bx * 2.1, by * 2.1), 1.0, faint, 0.35, true);
      draw.line(toFrame(v, aUse[0], aUse[1]), toFrame(v, info.projection[0], info.projection[1]), 1.3, muted, 0.75, true);
      draw.ribbon(toFrame(v, 0, 0), toFrame(v, info.projection[0], info.projection[1]), 5.5, 5.5, hitCol, 0.65);
    }
  }
}

function unit2(v: Vec2): Vec2 {
  const n = Math.hypot(v[0], v[1]);
  return n < 1e-6 ? [1, 0] : [v[0] / n, v[1] / n];
}
