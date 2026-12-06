/**
 * Light form for "Landscapes and local search":
 * Lantern fog-of-war expedition across a rugged multi-well terrain: each
 * climber lights up the ground along its path, showing single hill climbers
 * getting trapped in local basins while multi-restart explorers locate the
 * deepest global pit.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import { GLOBAL_MIN, ruggedLoss, runSearch, type SearchRun } from "./model";

export interface LocalSearchLightState {
  mode: "random" | "hill";
  restarts: number;
  seed: number;
}

const MAX_PHOTONS = 1024;

export class LocalSearchLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: LocalSearchLightState;
  private cachedKey = "";
  private run: SearchRun | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: LocalSearchLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): SearchRun {
    const { mode, restarts, seed } = this.state;
    const key = `${mode}|${restarts}|${seed}`;
    if (!this.run || key !== this.cachedKey) {
      this.cachedKey = key;
      this.run = runSearch(mode, restarts, 180, seed);
    }
    return this.run;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.14, pitch: 0.3, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const run = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { accent, counter } = frame.palette;
    const side = Math.floor(Math.sqrt(this.count));
    const heads = run.paths.map((p) => p[p.length - 1]);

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
      const loss = ruggedLoss(x, y);
      const depth = Math.max(0, Math.min(1, (2.2 - loss) / 1.9));
      let lit = 0.22;
      for (const [hx, hy] of heads) {
        lit = Math.max(lit, Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / 0.8));
      }
      const q = toFrame(v, x, y, (loss - 1.5) * 0.35);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = counter[0] * (1 - depth) + accent[0] * depth;
      frame.colour[o + 1] = counter[1] * (1 - depth) + accent[1] * depth;
      frame.colour[o + 2] = counter[2] * (1 - depth) + accent[2] * depth;
      frame.size[i] = 2.4 + 2.4 * lit;
      frame.alpha[i] = 0.08 + 0.36 * lit;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const run = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { mode } = this.state;
    const { accent, counter, ink } = frame.palette;

    drawRectFrame(draw, v, -2.6, -2.15, 2.6, 2.15, ink, 0.16);
    if (mode === "hill") {
      for (const path of run.paths) {
        if (path.length >= 2) drawCurve2D(draw, v, path, counter, 0.72, 1.7, false, false, 0.08);
        const end = path[path.length - 1];
        drawCircle(draw, v, end[0], end[1], 0.09, accent, 0.92, 2.0, 18, 0.1);
      }
    } else {
      for (const [px, py] of run.paths[0].slice(0, 60)) {
        drawCircle(draw, v, px, py, 0.045, counter, 0.55, 1.2, 10, 0.08);
      }
    }
    drawCircle(draw, v, run.bestPoint[0], run.bestPoint[1], 0.15, ink, 0.98, 2.4, 24, 0.12);
    drawCircle(draw, v, GLOBAL_MIN[0], GLOBAL_MIN[1], 0.2, accent, 0.65, 1.6, 24, 0.06, true);
  }
}
