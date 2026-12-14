/**
 * Bootstrap ensemble of decision trees (Random Forest) on 2D labelled points.
 * Each tree is trained on a bootstrap resample with deterministic RNG; their
 * vote averages out the jagged axis-aligned variance of any single tree.
 */
import { createRng } from "@/viz/kit/math/rng";
import { CLASSES, gainAt, growTree, majority, splitCandidates, type Feature, type TreeNode } from "../decision-trees/model";
import type { LabelledPoint } from "../shared/data";

export function predictTree(node: TreeNode, x: number, y: number): number {
  let cur = node;
  while (cur.split && cur.left && cur.right) {
    const v = cur.split.feature === 0 ? x : y;
    cur = v < cur.split.threshold ? cur.left : cur.right;
  }
  return majority(cur.counts);
}

export interface Forest {
  trees: TreeNode[];
}

export function trainForest(points: readonly LabelledPoint[], numTrees: number, splitsPerTree: number, seed = 1): Forest {
  const rng = createRng(seed);
  const n = points.length;
  const trees: TreeNode[] = [];
  for (let t = 0; t < numTrees; t++) {
    const boot: LabelledPoint[] = [];
    for (let i = 0; i < n; i++) {
      boot.push(points[Math.floor(rng.next() * n)]);
    }
    trees.push(growTree(boot, splitsPerTree, "gini"));
  }
  return { trees };
}

/** Class vote probabilities across the forest at (x, y). */
export function forestProbs(forest: Forest, x: number, y: number): number[] {
  const votes = new Array<number>(CLASSES).fill(0);
  const m = Math.max(1, forest.trees.length);
  for (const tree of forest.trees) votes[predictTree(tree, x, y)]++;
  return votes.map((v) => v / m);
}

export function predictForest(forest: Forest, x: number, y: number): number {
  const probs = forestProbs(forest, x, y);
  return probs.reduce((best, p, k) => (p > probs[best] ? k : best), 0);
}

export interface VoteNode {
  label: number;
  feature?: Feature;
  threshold?: number;
  left?: VoteNode;
  right?: VoteNode;
}
export interface VoteSlip {
  rows: number[];
  node: VoteNode;
}

export function growVoteSlip(points: readonly LabelledPoint[], seed: number, index: number): VoteSlip {
  const rng = createRng(seed * 8191 + index * 251 + 13);
  const rows = points.map(() => Math.floor(rng.next() * points.length));
  function grow(ids: number[], remaining: number): VoteNode {
    const label = Number(ids.filter(i => points[i].c === 1).length > ids.length / 2);
    const node: VoteNode = { label };
    if (remaining === 0 || ids.every(i => points[i].c === points[ids[0]].c)) return node;
    const feature = Math.floor(rng.next() * 2) as Feature;
    node.feature = feature;
    let best = 1e-12;
    for (const threshold of splitCandidates(points, ids, feature)) {
      const split = gainAt(points, ids, feature, threshold, "gini", true);
      if (split.gain <= best) continue;
      best = split.gain;
      node.threshold = threshold;
    }
    if (node.threshold === undefined) return node;
    const split = gainAt(points, ids, feature, node.threshold, "gini", true);
    node.left = grow(split.left, remaining - 1);
    node.right = grow(split.right, remaining - 1);
    return node;
  }
  return { rows, node: grow(rows, 2) };
}

export function slipPrediction(node: VoteNode, point: LabelledPoint): number {
  if (node.threshold === undefined || !node.left || !node.right) return node.label;
  return slipPrediction((node.feature === 0 ? point.x : point.y) <= node.threshold ? node.left : node.right, point);
}

export function tallyVotes(votes: readonly number[], bags: readonly (readonly number[])[], trainingRow: number | null) {
  const included = votes.map((_, i) => trainingRow === null || !bags[i].includes(trainingRow));
  const eligible = votes.filter((_, i) => included[i]);
  const b = eligible.filter(vote => vote === 1).length;
  const a = eligible.length - b;
  return { included, a, b, winner: eligible.length === 0 ? null : Number(b > a) };
}
