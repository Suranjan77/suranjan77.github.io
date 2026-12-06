/**
 * Light form for "Decision trees":
 * Stained-glass guillotine shutters slicing the 2D plane along axis-aligned
 * thresholds into pure coloured leaf panes. Pure leaves glow in their single
 * class hue; impure mixed leaves wash toward pale white flux.
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, drawRectFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { LabelledPoint } from "../shared/data";
import { growTree, impurity, majority, type Criterion, type TreeNode } from "./model";

export interface DecisionTreeLightState {
  points: readonly LabelledPoint[];
  splits: number;
  criterion: Criterion;
}

const CLASS_COL: readonly (readonly [number, number, number])[] = [
  [0.95, 0.62, 0.28],
  [0.38, 0.82, 0.96],
  [0.58, 0.94, 0.68],
];

function collectLeaves(node: TreeNode, out: TreeNode[]): void {
  if (!node.left || !node.right) {
    out.push(node);
    return;
  }
  collectLeaves(node.left, out);
  collectLeaves(node.right, out);
}

function collectSplits(node: TreeNode, out: { node: TreeNode }[]): void {
  if (node.split && node.left && node.right) {
    out.push({ node });
    collectSplits(node.left, out);
    collectSplits(node.right, out);
  }
}

const MAX_PHOTONS = 900;

export class DecisionTreeLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: DecisionTreeLightState;

  constructor(capacity: number, private view: () => StageView | null, initial: DecisionTreeLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: 0, pitch: 0.03, zoom: 1 };
  }

  write(frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.5);
    const { points, splits, criterion } = this.state;
    const { ink } = frame.palette;
    const root = growTree(points, splits, criterion);
    const leaves: TreeNode[] = [];
    collectLeaves(root, leaves);

    const perLeaf = Math.max(8, Math.floor(this.count / Math.max(1, leaves.length)));
    let slot = 0;
    for (const leaf of leaves) {
      const [x0, x1, y0, y1] = leaf.bounds;
      const cls = majority(leaf.counts);
      const col = CLASS_COL[cls] ?? CLASS_COL[0];
      const imp = Math.min(1, impurity(leaf.counts, criterion) * (criterion === "gini" ? 1.5 : 0.65));
      for (let j = 0; j < perLeaf && slot < this.count; j++, slot++) {
        const o = slot * 3;
        const u = ((j * 0.6180339) % 1);
        const w = ((j * 0.3712345) % 1);
        const x = Math.max(-2.7, Math.min(2.7, x0 + u * (x1 - x0)));
        const y = Math.max(-2.2, Math.min(2.2, y0 + w * (y1 - y0)));
        const q = toFrame(v, x, y);
        // Impure regions desaturate toward white flux; pure panes glow crisp hue
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0] * (1 - 0.55 * imp) + ink[0] * (0.55 * imp);
        frame.colour[o + 1] = col[1] * (1 - 0.55 * imp) + ink[1] * (0.55 * imp);
        frame.colour[o + 2] = col[2] * (1 - 0.55 * imp) + ink[2] * (0.55 * imp);
        frame.size[slot] = 3.2;
        frame.alpha[slot] = 0.22;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.5);
    const { points, splits, criterion } = this.state;
    const { ink } = frame.palette;
    const root = growTree(points, splits, criterion);
    const internal: { node: TreeNode }[] = [];
    collectSplits(root, internal);

    drawRectFrame(draw, v, -2.75, -2.25, 2.75, 2.25, ink, 0.2);

    // Axis-aligned guillotine shutter lines
    for (const { node } of internal) {
      if (!node.split) continue;
      const [x0, x1, y0, y1] = node.bounds;
      const cx0 = Math.max(-2.75, x0);
      const cx1 = Math.min(2.75, x1);
      const cy0 = Math.max(-2.25, y0);
      const cy1 = Math.min(2.25, y1);
      const t = node.split.threshold;
      const alpha = Math.max(0.35, 0.92 - node.depth * 0.1);
      if (node.split.feature === 0 && t > cx0 && t < cx1) {
        draw.line(toFrame(v, t, cy0, 0.05), toFrame(v, t, cy1, 0.05), 1.9, ink, alpha);
      } else if (node.split.feature === 1 && t > cy0 && t < cy1) {
        draw.line(toFrame(v, cx0, t, 0.05), toFrame(v, cx1, t, 0.05), 1.9, ink, alpha);
      }
    }

    // Data stars
    for (const pt of points) {
      drawCircle(draw, v, Math.max(-2.65, Math.min(2.65, pt.x)), Math.max(-2.15, Math.min(2.15, pt.y)), 0.075, CLASS_COL[pt.c], 0.95, 1.9, 18, 0.07);
    }
  }
}
