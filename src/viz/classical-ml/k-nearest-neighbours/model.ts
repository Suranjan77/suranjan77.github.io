/**
 * k-nearest neighbours on labelled points in the plane, with three distances.
 */
import type { LabelledPoint } from "../shared/data";

export const metrics = ["l2", "l1", "linf"] as const;
export type Metric = (typeof metrics)[number];
export const metricLabels: Record<Metric, string> = { l2: "Euclidean (L2)", l1: "Manhattan (L1)", linf: "Chebyshev (L∞)" };

export function distance(metric: Metric, ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  if (metric === "l1") return dx + dy;
  if (metric === "linf") return Math.max(dx, dy);
  return Math.hypot(dx, dy);
}

/** Indices of the k nearest points to (x, y), nearest first. Ties keep the original order. */
export function nearest(points: readonly LabelledPoint[], x: number, y: number, k: number, metric: Metric, skip = -1): number[] {
  const order: { i: number; d: number }[] = [];
  points.forEach((p, i) => {
    if (i !== skip) order.push({ i, d: distance(metric, x, y, p.x, p.y) });
  });
  order.sort((a, b) => a.d - b.d || a.i - b.i);
  return order.slice(0, Math.max(0, Math.min(k, order.length))).map((o) => o.i);
}

export interface Vote {
  /** The winning class. */
  label: number;
  /** Votes per class. */
  votes: number[];
  /** Neighbour indices, nearest first. */
  neighbours: number[];
  /** Distance to the k-th neighbour: the radius of the k-ball. */
  radius: number;
}

/**
 * Majority vote of the k nearest points. A tie goes to the tied class whose
 * nearest member is closest, which is the same as asking fewer neighbours.
 */
export function classify(points: readonly LabelledPoint[], x: number, y: number, k: number, metric: Metric, classes = 3, skip = -1): Vote {
  const neighbours = nearest(points, x, y, k, metric, skip);
  const votes = new Array<number>(classes).fill(0);
  for (const i of neighbours) votes[points[i].c]++;
  const top = Math.max(...votes);
  let label = 0;
  for (const i of neighbours) {
    if (votes[points[i].c] === top) {
      label = points[i].c;
      break;
    }
  }
  const last = neighbours[neighbours.length - 1];
  const radius = last === undefined ? 0 : distance(metric, x, y, points[last].x, points[last].y);
  return { label, votes, neighbours, radius };
}

/** Accuracy on `test` of kNN trained on `train`. */
export function accuracy(train: readonly LabelledPoint[], test: readonly LabelledPoint[], k: number, metric: Metric, classes = 3): number {
  let right = 0;
  for (const p of test) if (classify(train, p.x, p.y, k, metric, classes).label === p.c) right++;
  return test.length ? right / test.length : 1;
}

/** Accuracy on the training points themselves, each counting as its own neighbour. */
export const trainingAccuracy = (train: readonly LabelledPoint[], k: number, metric: Metric, classes = 3) => accuracy(train, train, k, metric, classes);

/** Points on the boundary of the unit ball of each distance, for drawing the k-ball. */
export function unitBall(metric: Metric, segments = 64): [number, number][] {
  if (metric === "l1") return [[1, 0], [0, 1], [-1, 0], [0, -1]];
  if (metric === "linf") return [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  return Array.from({ length: segments }, (_, i) => [Math.cos((2 * Math.PI * i) / segments), Math.sin((2 * Math.PI * i) / segments)] as [number, number]);
}

export const neighbourFixture: readonly LabelledPoint[] = [
  { x: 0, y: .2, c: 0 }, { x: 0, y: -.5, c: 1 },
  { x: -1, y: 0, c: 1 }, { x: 1, y: 0, c: 0 },
  { x: 0, y: 1.5, c: 0 }, { x: 1.5, y: 1.5, c: 1 },
  { x: -1.8, y: 1.5, c: 0 }, { x: 1.8, y: -1.5, c: 1 },
  { x: -1.8, y: -1.8, c: 1 }, { x: 2.2, y: .3, c: 0 },
  { x: -2.3, y: -.3, c: 0 }, { x: .1, y: -2.5, c: 1 },
];

export function scaledNeighbours(points: readonly LabelledPoint[], x: number, y: number, k: number, xScale: number) {
  const scaled = points.map(point => ({ ...point, x: point.x * xScale }));
  const vote = classify(scaled, x * xScale, y, k, "l2", 2);
  const ordered = nearest(scaled, x * xScale, y, points.length, "l2");
  const distances = scaled.map(point => distance("l2", x * xScale, y, point.x, point.y));
  return { ...vote, ordered, distances };
}
