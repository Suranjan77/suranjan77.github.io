import { likelihoodComparison } from "./experiment";

export const buses = [[-1, 0, 1], [-1, 0, 1, 5], [1, 1, 1]];
export type Fit = { mu: number; width: number; data: number; showOptimum: number };
export function load({ data, mu, width }: Fit) {
  return likelihoodComparison(buses[data], [mu, width], [0, 1]);
}
export function runs(replay: number) {
  const i = replay % 4;
  return [
    { data: 1, mu: 0, width: 1, limit: [10, 11, 12, 13][i] },
    { data: 0, mu: 0, width: 2, limit: [4, 3.8, 3.9, 3.7][i] },
    { data: 0, mu: 0, width: 1, limit: [9.5, 9.2, 9.4, 9.1][i] },
  ].map(({ data, mu, width, limit }, round) => ({
    start: { data, mu, width, showOptimum: 0 }, limit,
    won: (state: Fit) => state.data === (round === 1 ? 0 : 1) && -load(state).total <= limit,
  }));
}
