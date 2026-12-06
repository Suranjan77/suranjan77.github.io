/**
 * Pilot-grade 3D optical waveguide circuit for "Chain rule and computational graphs":
 * Nine translucent glass optical couplers suspended in 3D space, linked by
 * volumetric mist waveguides carrying forward values (cyan) and signed backward
 * blame return pulses (amber + / cyan −). When ReLU is dead (z < 0), the gate
 * shutter closes and extinguishes all upstream backward waveguides!
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { edges, evaluate, phaseView, type Activation, type NodeId, type Params } from "./model";

export interface ChainRuleLightState {
  params: Params;
  act: Activation;
  phase: number;
}

export const NODE_POS: Record<NodeId, [number, number, number]> = {
  w: [-2.75, 0.92, -0.25],
  x: [-2.75, -0.18, -0.25],
  b: [-1.45, -1.12, -0.15],
  y: [1.25, -1.12, 0.1],
  u: [-1.55, 0.42, -0.12],
  z: [-0.35, 0.08, 0.0],
  p: [0.75, 0.08, 0.1],
  e: [1.85, -0.18, 0.18],
  L: [2.85, -0.18, 0.25],
};

const MAX_PHOTONS = 950;

export class ChainRuleLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.88;
  state: ChainRuleLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: ChainRuleLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.16, pitch: 0.12, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.0);
    const { params, act, phase } = this.state;
    const ev = evaluate(params, act);
    const pv = phaseView(phase);
    const { accent, counter, ink } = frame.palette;

    const perEdge = Math.floor(this.count / edges.length);
    let slot = 0;

    for (let eIdx = 0; eIdx < edges.length; eIdx++) {
      const edge = edges[eIdx];
      const key = `${edge.from}>${edge.to}`;
      const a = NODE_POS[edge.from];
      const b = NODE_POS[edge.to];
      const isActive = pv.active.has(key);
      const isGraded = pv.graded.has(edge.from) && pv.graded.has(edge.to);
      const isValued = pv.valued.has(edge.to);
      const gVal = ev.grad[edge.from];
      const deadBackward = isGraded && Math.abs(gVal) < 1e-6;

      for (let j = 0; j < perEdge && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const speed = pv.direction === "backward" && isGraded ? -0.46 : 0.38;
        const u = ((j / perEdge + frame.time * speed) % 1 + 1) % 1;
        const q = toFrame(v, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);

        let col = ink;
        let alpha = 0.06;
        let size = 3.0;
        if (pv.direction === "backward" && isGraded) {
          col = gVal >= 0 ? accent : counter;
          alpha = deadBackward ? 0.03 : isActive ? 0.78 : 0.42;
          size = deadBackward ? 2.0 : isActive ? 6.0 : 4.2;
        } else if (isValued) {
          col = isActive ? accent : counter;
          alpha = isActive ? 0.72 : 0.28;
          size = isActive ? 5.2 : 3.6;
        }
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = size;
        frame.alpha[slot] = alpha;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.6, 2.0);
    const { params, act, phase } = this.state;
    const ev = evaluate(params, act);
    const pv = phaseView(phase);
    const { accent, counter, ink } = frame.palette;

    // Volumetric glowing waveguides
    for (const edge of edges) {
      const key = `${edge.from}>${edge.to}`;
      const a = NODE_POS[edge.from];
      const b = NODE_POS[edge.to];
      const isActive = pv.active.has(key);
      const isGraded = pv.graded.has(edge.from);
      const dead = isGraded && Math.abs(ev.grad[edge.from]) < 1e-6;
      const col = isActive ? accent : isGraded ? (ev.grad[edge.from] >= 0 ? accent : counter) : ink;
      const pA = toFrame(v, a[0], a[1], a[2]);
      const pB = toFrame(v, b[0], b[1], b[2]);
      if (!dead && (isActive || isGraded)) {
        draw.ribbon(pA, pB, isActive ? 7.5 : 4.0, isActive ? 7.5 : 4.0, col, isActive ? 0.52 : 0.22);
      }
      draw.line(pA, pB, isActive ? 2.2 : 1.3, col, dead ? 0.14 : isActive ? 0.95 : isGraded ? 0.6 : 0.24, dead);
    }

    // 3D glass optical coupler discs
    (Object.keys(NODE_POS) as NodeId[]).forEach((id) => {
      const [nx, ny, nz] = NODE_POS[id];
      const valued = pv.valued.has(id);
      const graded = pv.graded.has(id);
      const dead = graded && Math.abs(ev.grad[id]) < 1e-6;
      const col = graded ? (dead ? ink : ev.grad[id] >= 0 ? accent : counter) : valued ? counter : ink;
      draw.quad(
        toFrame(v, nx - 0.34, ny - 0.34, nz),
        toFrame(v, nx + 0.34, ny - 0.34, nz),
        toFrame(v, nx + 0.34, ny + 0.34, nz),
        toFrame(v, nx - 0.34, ny + 0.34, nz),
        col,
        dead ? 0.01 : graded ? 0.075 : 0.03,
        false,
      );
      drawCircle(draw, v, nx, ny, 0.35, col, dead ? 0.24 : graded ? 0.98 : valued ? 0.75 : 0.32, graded ? 2.4 : 1.6, 28, nz);
    });
  }
}
