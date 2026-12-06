/**
 * Light form for "Random forests":
 * 16-projector voting amphitheatre: individual bootstrap trees cast noisy
 * jagged axis-aligned boundaries; their superimposed vote averages into a
 * calm, smooth probability field whose boundary confidence glows crisp.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { LabelledPoint } from "../shared/data";
import { forestProbs, trainForest, type Forest } from "./model";

export interface RandomForestLightState {
  points: readonly LabelledPoint[];
  numTrees: number;
  splitsPerTree: number;
  seed: number;
}

const CLASS_COL: readonly (readonly [number, number, number])[] = [
  [0.95, 0.62, 0.28],
  [0.38, 0.82, 0.96],
  [0.58, 0.94, 0.68],
];

const MAX_PHOTONS = 1024;

export class RandomForestLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: RandomForestLightState;
  private cachedKey = "";
  private forest: Forest | null = null;

  constructor(capacity: number, private view: () => StageView | null, initial: RandomForestLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensure(): Forest {
    const { points, numTrees, splitsPerTree, seed } = this.state;
    const key = `${points.length}|${points[0]?.x.toFixed(2)}|${numTrees}|${splitsPerTree}|${seed}`;
    if (!this.forest || key !== this.cachedKey) {
      this.cachedKey = key;
      this.forest = trainForest(points, numTrees, splitsPerTree, seed);
    }
    return this.forest;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const forest = this.ensure();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const side = Math.floor(Math.sqrt(this.count));

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      if (i >= side * side) {
        frame.free[i] = 1;
        continue;
      }
      const r = Math.floor(i / side);
      const c = i % side;
      const x = -2.6 + (c / (side - 1)) * 5.2;
      const y = -2.2 + (r / (side - 1)) * 4.4;
      const probs = forestProbs(forest, x, y);
      const conf = Math.max(...probs);
      let cr = 0;
      let cg = 0;
      let cb = 0;
      for (let k = 0; k < 3; k++) {
        cr += probs[k] * CLASS_COL[k][0];
        cg += probs[k] * CLASS_COL[k][1];
        cb += probs[k] * CLASS_COL[k][2];
      }
      const q = toFrame(v, x, y);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = cr; frame.colour[o + 1] = cg; frame.colour[o + 2] = cb;
      frame.size[i] = 2.6 + 1.4 * conf;
      frame.alpha[i] = 0.14 + 0.16 * conf;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { points } = this.state;
    const { ink } = frame.palette;
    drawRectFrame(draw, v, -2.75, -2.3, 2.75, 2.3, ink, 0.16);
    for (const pt of points) {
      drawCircle(draw, v, pt.x, pt.y, 0.075, CLASS_COL[pt.c], 0.95, 1.9, 18, 0.06);
    }
  }
}
