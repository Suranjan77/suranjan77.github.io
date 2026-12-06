/**
 * Light form for "Genetic algorithms":
 * Generational star constellation over a rugged fitness landscape: elite
 * parents glow amber and splice coordinates via subtle crossover filaments,
 * while mutation rate tunes the balance between convergence and diversity.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { GLOBAL_MIN, ruggedLoss } from "../landscapes-and-local-search/model";
import { evolveGa, type GaGeneration } from "./model";

export interface GaLightState {
  generation: number;
  mutation: number;
  seed: number;
}

const MAX_PHOTONS = 900;

export class GaLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: GaLightState;
  private cachedKey = "";
  private gen: GaGeneration | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: GaLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): GaGeneration {
    const { generation, mutation, seed } = this.state;
    const key = `${generation}|${mutation.toFixed(2)}|${seed}`;
    if (!this.gen || key !== this.cachedKey) {
      this.cachedKey = key;
      this.gen = evolveGa(32, generation, mutation, seed);
    }
    return this.gen;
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
      if (i >= side * side) {
        frame.free[i] = 1;
        continue;
      }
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
      frame.alpha[i] = 0.1 + 0.24 * depth;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const gen = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.6, -2.15, 2.6, 2.15, ink, 0.16);
    drawCircle(draw, v, GLOBAL_MIN[0], GLOBAL_MIN[1], 0.2, accent, 0.55, 1.5, 24, 0.04, true);

    // Elite crossover filaments
    for (let i = 0; i < 6; i++) {
      const a = gen.pop[i];
      const b = gen.pop[(i + 1) % 6];
      draw.line(toFrame(v, a.x, a.y, 0.05), toFrame(v, b.x, b.y, 0.05), 1.2, accent, 0.42);
    }

    gen.pop.forEach((ind, i) => {
      const elite = i < 6;
      drawCircle(draw, v, ind.x, ind.y, elite ? 0.095 : 0.06, elite ? accent : counter, elite ? 0.96 : 0.72, elite ? 2.1 : 1.4, 16, 0.08);
    });
    drawCircle(draw, v, gen.best.x, gen.best.y, 0.15, ink, 0.98, 2.3, 24, 0.1);
  }
}
