/**
 * Classification trees (CART) on points in the plane: axis-aligned splits
 * chosen to reduce Gini impurity or entropy, grown best-first.
 */
import type { LabelledPoint } from "../shared/data";

export const criteria = ["gini", "entropy"] as const;
export type Criterion = (typeof criteria)[number];
export const CLASSES = 3;
export const BOUNDS: Bounds = [-3, 3, -3, 3];

/** [xMin, xMax, yMin, yMax] */
export type Bounds = [number, number, number, number];
export type Feature = 0 | 1;

export function counts(points: readonly LabelledPoint[], idx: readonly number[]): number[] {
  const c = new Array<number>(CLASSES).fill(0);
  for (const i of idx) c[points[i].c]++;
  return c;
}

export function impurity(c: readonly number[], criterion: Criterion): number {
  const n = c.reduce((a, b) => a + b, 0);
  if (n === 0) return 0;
  let s = 0;
  for (const k of c) {
    const p = k / n;
    if (p > 0) s += criterion === "gini" ? p * (1 - p) : -p * Math.log2(p);
  }
  return s;
}

const coord = (p: LabelledPoint, f: Feature) => (f === 0 ? p.x : p.y);

/** Impurity decrease from splitting `idx` at feature < threshold. */
export function gainAt(points: readonly LabelledPoint[], idx: readonly number[], feature: Feature, threshold: number, criterion: Criterion, inclusive = false) {
  const takesLeft = (i: number) => inclusive ? coord(points[i], feature) <= threshold : coord(points[i], feature) < threshold;
  const left = idx.filter(takesLeft);
  const right = idx.filter(i => !takesLeft(i));
  const cl = counts(points, left);
  const cr = counts(points, right);
  const n = idx.length || 1;
  const parent = impurity(counts(points, idx), criterion);
  const il = impurity(cl, criterion);
  const ir = impurity(cr, criterion);
  return { gain: parent - (left.length / n) * il - (right.length / n) * ir, left, right, leftImpurity: il, rightImpurity: ir, parent };
}

export interface Split {
  feature: Feature;
  threshold: number;
  gain: number;
}

/** The best split of `idx`: every midpoint between neighbouring values, on both features. */
export function bestSplit(points: readonly LabelledPoint[], idx: readonly number[], criterion: Criterion): Split | null {
  let best: Split | null = null;
  for (const feature of [0, 1] as Feature[]) {
    const values = [...new Set(idx.map((i) => coord(points[i], feature)))].sort((a, b) => a - b);
    for (let k = 1; k < values.length; k++) {
      const threshold = (values[k - 1] + values[k]) / 2;
      const { gain } = gainAt(points, idx, feature, threshold, criterion);
      if (!best || gain > best.gain + 1e-12) best = { feature, threshold, gain };
    }
  }
  return best;
}

/** Gain for every threshold along one feature, for drawing the gain curve. */
export function gainCurve(points: readonly LabelledPoint[], feature: Feature, criterion: Criterion, samples = 121): { t: number; gain: number }[] {
  const idx = points.map((_, i) => i);
  return Array.from({ length: samples }, (_, k) => {
    const t = BOUNDS[0] + ((BOUNDS[1] - BOUNDS[0]) * k) / (samples - 1);
    return { t, gain: gainAt(points, idx, feature, t, criterion).gain };
  });
}

export interface TreeNode {
  id: number;
  depth: number;
  idx: number[];
  counts: number[];
  bounds: Bounds;
  split?: Split;
  left?: TreeNode;
  right?: TreeNode;
}

export const majority = (c: readonly number[]) => c.reduce((best, v, k) => (v > c[best] ? k : best), 0);

/**
 * Grows a tree best-first: each of `splits` rounds splits the leaf whose best
 * split removes the most impurity in total (gain × leaf size). Stops early
 * when no leaf can be improved.
 */
export function growTree(points: readonly LabelledPoint[], splits: number, criterion: Criterion): TreeNode {
  let nextId = 0;
  const make = (idx: number[], depth: number, bounds: Bounds): TreeNode => ({ id: nextId++, depth, idx, counts: counts(points, idx), bounds });
  const root = make(points.map((_, i) => i), 0, BOUNDS);
  const leaves: { node: TreeNode; split: Split | null }[] = [{ node: root, split: bestSplit(points, root.idx, criterion) }];
  for (let s = 0; s < splits; s++) {
    let pick = -1;
    let score = 1e-12;
    leaves.forEach((l, k) => {
      if (l.split && l.split.gain * l.node.idx.length > score) {
        score = l.split.gain * l.node.idx.length;
        pick = k;
      }
    });
    if (pick < 0) break;
    const { node, split } = leaves[pick];
    const sp = split!;
    const { left, right } = gainAt(points, node.idx, sp.feature, sp.threshold, criterion);
    const [x0, x1, y0, y1] = node.bounds;
    const lb: Bounds = sp.feature === 0 ? [x0, sp.threshold, y0, y1] : [x0, x1, y0, sp.threshold];
    const rb: Bounds = sp.feature === 0 ? [sp.threshold, x1, y0, y1] : [x0, x1, sp.threshold, y1];
    node.split = sp;
    node.left = make(left, node.depth + 1, lb);
    node.right = make(right, node.depth + 1, rb);
    leaves.splice(pick, 1, { node: node.left, split: bestSplit(points, left, criterion) }, { node: node.right, split: bestSplit(points, right, criterion) });
  }
  return root;
}

export function leafFor(tree: TreeNode, x: number, y: number): TreeNode {
  let node = tree;
  while (node.split && node.left && node.right) node = (node.split.feature === 0 ? x : y) < node.split.threshold ? node.left : node.right;
  return node;
}

export const predict = (tree: TreeNode, x: number, y: number) => majority(leafFor(tree, x, y).counts);

export function leaves(tree: TreeNode): TreeNode[] {
  if (!tree.left || !tree.right) return [tree];
  return [...leaves(tree.left), ...leaves(tree.right)];
}

export function depth(tree: TreeNode): number {
  return tree.left && tree.right ? 1 + Math.max(depth(tree.left), depth(tree.right)) : 0;
}

export function splitCandidates(points: readonly LabelledPoint[], idx: readonly number[], feature: Feature) {
  const values = [...new Set(idx.map(i => feature === 0 ? points[i].x : points[i].y))].sort((a, b) => a - b);
  return values.slice(0, -1).map((value, i) => (value + values[i + 1]) / 2);
}

export const trayPoints: readonly LabelledPoint[] = [
  { x: -2, y: 1.7, c: 0 }, { x: 0, y: 1.1, c: 0 }, { x: .8, y: -.8, c: 0 }, { x: 2, y: -.2, c: 1 },
];
export const xorPoints: readonly LabelledPoint[] = [
  { x: -1, y: -1, c: 0 }, { x: -1, y: 1, c: 1 }, { x: 1, y: -1, c: 1 }, { x: 1, y: 1, c: 0 },
];
export const treePoints: readonly LabelledPoint[] = [
  ...trayPoints, { x: -2.3, y: -2.2, c: 1 }, { x: -1.8, y: -.8, c: 1 }, { x: -1.2, y: .8, c: 0 }, { x: -.8, y: -.2, c: 0 },
  { x: .3, y: -2.1, c: 1 }, { x: 1.4, y: 2.2, c: 1 }, { x: 1.9, y: -1.5, c: 1 }, { x: 2.3, y: 1.5, c: 1 },
];

export interface TrayNode {
  id: number;
  ids: number[];
  bounds: Bounds;
  prediction: number;
  split?: { feature: Feature; threshold: number; left: TrayNode; right: TrayNode };
}

export function buildTrayTree(points: readonly LabelledPoint[], rules: readonly number[], id = 1, ids = points.map((_, i) => i), bounds: Bounds = BOUNDS): TrayNode {
  const node: TrayNode = { id, ids, bounds, prediction: majority(counts(points, ids)) };
  const rule = rules[id - 1];
  if (!rule || id >= 8) return node;
  const feature = (rule >= 16 ? 1 : 0) as Feature;
  const threshold = splitCandidates(points, ids, feature)[rule % 16 - 1];
  if (threshold === undefined) return node;
  const split = gainAt(points, ids, feature, threshold, "gini", true);
  const low = [...bounds] as Bounds;
  const high = [...bounds] as Bounds;
  low[feature * 2 + 1] = threshold;
  high[feature * 2] = threshold;
  node.split = { feature, threshold, left: buildTrayTree(points, rules, id * 2, split.left, low), right: buildTrayTree(points, rules, id * 2 + 1, split.right, high) };
  return node;
}

export function trayPath(tree: TrayNode, x: number, y: number): TrayNode[] {
  const split = tree.split;
  return split ? [tree, ...trayPath((split.feature === 0 ? x : y) <= split.threshold ? split.left : split.right, x, y)] : [tree];
}
