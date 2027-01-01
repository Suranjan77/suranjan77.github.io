import { twoPointPosterior } from "./posterior";

export const balanced = (support: number, mean: number) => Math.abs(support - mean) <= .03;

export function trial(replay: number) {
  const n = replay % 4;
  const goal = [.65, -.5, .8, -.7][n];
  const y = [.25, -.4, .6, -.2][n], sigma = [.65, 1.1, .9, .55][n];
  return { goal, y, sigma, mean: twoPointPosterior(y,sigma).mean, wind: [1.5, 1.7, 1.9, 2][n] };
}
