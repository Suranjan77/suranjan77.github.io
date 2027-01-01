import { nudgeOne, traceWeight } from "./trace";
export type State = { w: number; delta: number; pick: number };

export function bells(state: State, replay: number, fired: boolean) {
  const w = [1, 1.5, 2, .5][replay % 4];
  const { now, loss } = nudgeOne(state.w, state.pick as 0 | 1 | 2, state.delta);
  const target = traceWeight(w / 2).loss;
  const single = nudgeOne(w, replay % 2 ? 1 : 2, -.1).loss;
  // Symmetric about w = 1, so each pair of clicks releases exactly one tenth on average.
  const marks = [3, 5, 2, 4][replay % 4];
  const shaft = 1 + marks / 100;
  const aim = nudgeOne(shaft, 0, -marks / 50).loss;
  return [
    { start: { w, delta: -.1, pick: 0 }, target, won: Math.abs(now.loss - target) < 1e-7 },
    { start: { w, delta: -.1, pick: 0 }, target: single, won: fired && !!state.pick && Math.abs(loss - single) < 1e-7 },
    { start: { w: shaft, delta: 0, pick: 0 }, target: aim, won: fired && Math.abs(loss - aim) < 1e-7 },
  ];
}
