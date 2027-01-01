import type { LabelledPoint } from "../shared/data";
import { bestSplit, buildTrayTree, counts, gainAt, impurity, splitCandidates, trayPath, trayPoints, treePoints, xorPoints, type Feature, type TrayNode } from "./model";
import { warmthOf, windOf } from "../shared/days";

export function trays(days: readonly LabelledPoint[], ids: readonly number[], feature: Feature, narrow: boolean) {
  const left = narrow ? 16 : 42, width = (narrow ? 360 : 1000) - 2 * left, unit = width / ids.length;
  const value = (id: number) => feature ? days[id].y : days[id].x;
  const order = [...ids].sort((a, b) => value(a) - value(b));
  // Width counts days, so a tied run consumes several places but admits no cut inside it.
  const stops = order.flatMap((id, i) => i && value(id) !== value(order[i - 1]) ? [left + i * unit] : []);
  const nearest = (x: number) => stops.reduce((best, stop, i) =>
    Math.abs(stop - x) < Math.abs(stops[best] - x) ? i : best, 0);
  return { order, left, width, unit, stops, nearest, height: (mix: number) => mix * (narrow ? 294 : 384) };
}

export const initial = { data: [0, 0, 2, 1], node: [1, 1, 15, 1], axis: [0, 0, 1, 1], candidate: [5, 0, 10, 1], qx: [.5, -2.8, 2.8, .1], qy: [.5, -2.8, 2.8, .1], s1: [0, 0, 27, 1], s2: [0, 0, 27, 1], s3: [0, 0, 27, 1], s4: [0, 0, 27, 1], s5: [0, 0, 27, 1], s6: [0, 0, 27, 1], s7: [0, 0, 27, 1] } as const;
export const presets = [{ candidate: 0 }, { data: 1, candidate: 0 }, { data: 2, candidate: 0 }];
export const keys = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"] as const;
export const noCuts = Object.fromEntries(keys.map(key => [key, 0]));
export const measure = (feature: number, value: number) => feature ? `${windOf(value).toFixed(1)} km/h` : `${warmthOf(value).toFixed(1)}°`;
export const percent = (v: number) => `${+(v * 100).toFixed(1)}%`;

export function find(node: TrayNode, id: number): TrayNode | null {
  return node.id === id ? node : node.split ? find(node.split.left, id) ?? find(node.split.right, id) : null;
}
export const every = (node: TrayNode): TrayNode[] => node.split ? [node, ...every(node.split.left), ...every(node.split.right)] : [node];

export type State = Record<keyof typeof initial, number>;
export function orchard(state: State) {
  const days = [treePoints, trayPoints, xorPoints][state.data];
  const rules = keys.map(key => state[key]);
  const kept = buildTrayTree(days, rules);
  const focus = find(kept, state.node) ?? kept;
  const feature = (focus.split?.feature ?? state.axis) as Feature;
  const choices = splitCandidates(days, focus.ids, feature);
  const index = Math.min(state.candidate, choices.length - 1);
  const settled = Boolean(focus.split);
  const mix = (ids: readonly number[]) => impurity(counts(days, ids), "gini");
  const canCut = !settled && focus.id < 8 && choices.length > 0;
  const trying = canCut && mix(focus.ids) > 0;
  const threshold = focus.split?.threshold ?? (trying ? choices[index] : undefined);
  const split = threshold === undefined ? null : gainAt(days, focus.ids, feature, threshold, "gini", true);
  // The tree on show includes the cut that is being tried.
  const tree = trying ? buildTrayTree(days, rules.map((rule, i) => i === focus.id - 1 ? feature * 16 + index + 1 : rule)) : kept;
  const nodes = every(tree);
  const route = trayPath(tree, state.qx, state.qy), leaf = route.at(-1)!;
  const wrong = days.filter(p => trayPath(tree, p.x, p.y).at(-1)!.prediction !== p.c).length;
  const best = trying ? bestSplit(days, focus.ids, "gini") : null;

  return { days, rules, kept, focus, feature, choices, index, settled, mix, trying, threshold, split, tree, nodes, route, leaf, wrong, best };
}

export function target(round: number, replay: number) {
  const axis = replay % 2;
  const data = [1, 2, 0][round];
  const limit = round === 0 ? (axis ? .29 : .1) : round === 1 ? (axis ? .12 : .05) : axis ? .39 : .34;
  return { limit, start: { data, axis, candidate: 0, node: 1, ...noCuts } };
}

export function cleared(round: number, replay: number, state: State, open: boolean) {
  const { split, focus } = orchard(state), goal = target(round, replay);
  return open && !!split && state.data === goal.start.data && (round === 1 ? focus.id > 1 : focus.id === 1)
    && split.parent - split.gain < goal.limit;
}
