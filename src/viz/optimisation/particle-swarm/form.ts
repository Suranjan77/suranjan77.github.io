/**
 * Light form for "Particle swarm optimisation":
 * 24-comet flock gliding over the rugged landscape: each comet shows its
 * velocity arrow, a faint tether to its personal best p_best, and is pulled
 * toward the bright pearl-white global beacon g_best.
 */
import type { Pose } from "@/features/field/camera";
import { drawArrow, drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { GLOBAL_MIN, ruggedLoss } from "../landscapes-and-local-search/model";
import { runPso, type SwarmState } from "./model";

export interface PsoLightState {
  steps: number;
  inertia: number;
  social: number;
  seed: number;
}

const MAX_PHOTONS = 900;

export class PsoLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: PsoLightState;
  private cachedKey = "";
  private swarm: SwarmState | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: PsoLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): SwarmState {
    const { steps, inertia, social, seed } = this.state;
    const key = `${steps}|${inertia.toFixed(2)}|${social.toFixed(2)}|${seed}`;
    if (!this.swarm || key !== this.cachedKey) {
      this.cachedKey = key;
      this.swarm = runPso(24, steps, inertia, 1.2, social, seed);
    }
    return this.swarm;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.04, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter } = frame.palette;
    const side = Math.floor(Math.sqrt(this.count));
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= side * side) { frame.free[i] = 1; continue; }
      const r = Math.floor(i / side);
      const c = i % side;
      const x = -2.5 + (c / (side - 1)) * 5.0;
      const y = -2.1 + (r / (side - 1)) * 4.2;
      const depth = Math.max(0, Math.min(1, (2.2 - ruggedLoss(x, y)) / 1.9));
      const q = toFrame(v, x, y);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - depth) + accent[0] * depth;
      frame.colour[o + 1] = counter[1] * (1 - depth) + accent[1] * depth;
      frame.colour[o + 2] = counter[2] * (1 - depth) + accent[2] * depth;
      frame.size[i] = 2.4 + 1.8 * depth;
      frame.alpha[i] = 0.1 + 0.22 * depth;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const swarm = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.6, -2.15, 2.6, 2.15, ink, 0.16);
    drawCircle(draw, v, GLOBAL_MIN[0], GLOBAL_MIN[1], 0.2, accent, 0.55, 1.5, 24, 0.04, true);

    for (const p of swarm.particles) {
      draw.line(toFrame(v, p.x, p.y, 0.05), toFrame(v, p.px, p.py, 0.05), 1.0, counter, 0.25, true);
      drawArrow(draw, v, p.x, p.y, p.x + p.vx * 0.7, p.y + p.vy * 0.7, counter, 0.78, 2.0, 0.07);
      drawCircle(draw, v, p.x, p.y, 0.07, accent, 0.92, 1.8, 16, 0.08);
    }
    drawCircle(draw, v, swarm.gx, swarm.gy, 0.16, ink, 0.98, 2.5, 24, 0.1);
  }
}
