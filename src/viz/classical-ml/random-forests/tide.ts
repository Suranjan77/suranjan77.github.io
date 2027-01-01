import { treePoints } from "../decision-trees/model";
import { growVoteSlip, slipPrediction, tallyVotes } from "./model";

export const most = 24;
export const spec = { count: [1, 1, most, 1], clones: [6, 0, most, 1], seed: [5, 0, 99, 1], chosen: [0, 0, 23, 1], train: [0, 0, 1, 1], row: [2, 0, 11, 1], oob: [0, 0, 1, 1], fixture: [0, 0, 1, 1] } as const;
export const presets = [{}, { fixture: 1, train: 1, row: 1, oob: 1 }];
export const newDays = [{ x: -2.2, y: 1.7, c: 0 }, { x: -1.7, y: .6, c: 1 }, { x: -.2, y: -1.7, c: 1 }, { x: .9, y: -.3, c: 0 }, { x: 1.8, y: 1.5, c: 1 }];
export const fixedBags = [[0, 0, 2, 3], [0, 1, 1, 3], [0, 1, 2, 2]];

export type State = Record<keyof typeof spec, number>;

export function forest(state: State, grown = Array.from({ length: most }, (_, i) => growVoteSlip(treePoints, state.seed, i))) {
  const fixed = Boolean(state.fixture), learned = fixed || Boolean(state.train);
  const different = Math.min(state.count, most), copies = Math.min(state.clones, most - different);
  const trees = [...grown.slice(0, different), ...Array.from({ length: copies }, () => grown[0])];
  const total = fixed ? 3 : trees.length;
  const days = learned ? treePoints : newDays;
  const row = fixed ? 1 : Math.min(state.row, days.length - 1);
  const day = days[row];
  const bags = fixed ? fixedBags : trees.map(tree => tree.rows);
  const votes = fixed ? [0, 1, 1] : trees.map(tree => slipPrediction(tree.node, day));
  const tally = tallyVotes(votes, bags, learned && state.oob ? row : null);
  const asked = tally.a + tally.b;
  const right = tally.winner === day.c;
  const chosen = Math.min(state.chosen, total - 1);
  // The first tree that may vote, and the first one that disagrees with it.
  const voters = votes.flatMap((_, i) => tally.included[i] ? [i] : []);
  const odd = voters.find(i => votes[i] !== votes[voters[0]]);

  const holes = newDays.map(p => trees.reduce((bits, t, i) => bits + (slipPrediction(t.node, p) !== p.c ? 2 ** i : 0), 0));
  return { fixed, learned, different, copies, trees, total, days, day, row, bags, votes, tally, asked, right, chosen, odd, holes };
}

export function picture(state: State, phone: boolean, won: boolean, lifted?: number, current = forest(state)) {
  const { row, learned, fixed, total, different, holes, votes, tally } = current;
  return [+phone, row, lifted === undefined ? +learned : 2, fixed ? total : different, +won, ...holes, ...votes.map((v, i) => (lifted === undefined ? tally.included[i] : !(lifted & (1 << i))) ? v : -1)];
}

export function opening(i: number, replay: number): State {
  const alt = replay % 2;
  const base = { count: 1, clones: alt ? 4 : 2, seed: 5 + alt, row: 2, chosen: 0, train: 0, fixture: 0, oob: 0 };
  if (i === 0) return base;
  if (i === 1) return { ...base, seed: 5, count: 5, clones: 0, row: 1, train: 1, fixture: 1 - alt };
  return { ...base, seed: alt ? 3 : 4, count: alt ? 3 : 5, clones: 0, row: 2 };
}

export function excluded({ bags, row }: ReturnType<typeof forest>) {
  return bags.reduce((mask, bag, i) => mask | (+bag.includes(row) << i), 0);
}

export function success(i: number, state: State, lifted = 0, current = forest(state)) {
  const { right, asked, day, votes, bags, tally } = current;
  if (i === 0) return right && !state.train;
  if (i === 1) return !!state.oob && lifted === excluded(current) && asked > 0 && right;
  return state.clones === 1 && tally.a === tally.b && right && tallyVotes(votes.slice(0, -1), bags, null).winner !== day.c;
}
