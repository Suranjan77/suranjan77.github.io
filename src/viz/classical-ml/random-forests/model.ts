/**
 * Bootstrap ensemble of decision trees (Random Forest) on 2D labelled points.
 * Each tree is trained on a bootstrap resample with deterministic RNG; their
 * vote averages out the jagged axis-aligned variance of any single tree.
 */
import { createRng } from "@/viz/kit/math/rng";
import { CLASSES, growTree, majority, type TreeNode } from "../decision-trees/model";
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
