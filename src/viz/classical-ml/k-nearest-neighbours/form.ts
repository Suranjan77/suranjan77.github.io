/**
 * Light form for "k-Nearest Neighbours":
 * Voronoi-like decision field across 3 classes of stars, with a metric-shaped
 * expanding k-sonar ring (L2 circle, L1 diamond, L∞ square) around a draggable
 * query beacon and laser spokes linking it to its k nearest neighbours.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawCurve2D, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { LabelledPoint } from "../shared/data";
import { classify, unitBall, type Metric } from "./model";

export interface KnnLightState {
  points: readonly LabelledPoint[];
  query: [number, number];
  k: number;
  metric: Metric;
}

const CLASS_COL: readonly (readonly [number, number, number])[] = [
  [0.95, 0.62, 0.28], // amber
  [0.38, 0.82, 0.96], // cyan
  [0.58, 0.94, 0.68], // mint
];

const MAX_PHOTONS = 1024;

export class KnnLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: KnnLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: KnnLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { points, k, metric } = this.state;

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
      const vote = classify(points, x, y, k, metric, 3);
      const col = CLASS_COL[vote.label] ?? CLASS_COL[0];
      const q = toFrame(v, x, y);
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
      frame.size[i] = 3.0;
      frame.alpha[i] = 0.2;
      frame.free[i] = 0;
    }
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.2, 2.5);
    const { points, query, k, metric } = this.state;
    const { ink } = frame.palette;

    drawRectFrame(draw, v, -2.75, -2.3, 2.75, 2.3, ink, 0.16);
    const vote = classify(points, query[0], query[1], k, metric, 3);
    const winCol = CLASS_COL[vote.label] ?? ink;

    // Metric-shaped k-sonar ball around query
    const ball = unitBall(metric, 48).map(([bx, by]): [number, number] => [
      query[0] + bx * vote.radius,
      query[1] + by * vote.radius,
    ]);
    drawCurve2D(draw, v, ball, winCol, 0.88, 2.0, true, true, 0.05);

    // Laser spokes to the k nearest neighbours
    for (const idx of vote.neighbours) {
      const pt = points[idx];
      draw.line(toFrame(v, query[0], query[1], 0.06), toFrame(v, pt.x, pt.y, 0.06), 1.6, CLASS_COL[pt.c], 0.78);
    }

    // Data stars
    points.forEach((pt, idx) => {
      const isNear = vote.neighbours.includes(idx);
      drawCircle(draw, v, pt.x, pt.y, isNear ? 0.1 : 0.075, CLASS_COL[pt.c], isNear ? 0.98 : 0.72, isNear ? 2.2 : 1.6, 18, 0.06);
    });

    // Draggable query beacon
    drawCircle(draw, v, query[0], query[1], 0.11, ink, 0.98, 2.4, 24, 0.08);
  }
}
