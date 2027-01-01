import type { spec } from "./Explorer";
import { predictLoss } from "./experiment";

export type State = Record<keyof typeof spec, number>;
export function route(s: State) {
  const h = Math.max(-2 - s.x, Math.min(2 - s.x, s.h));
  const values = predictLoss(s.x, h, !!s.quadratic);
  const gap = values.actual - (s.plan ? values.second : values.linear);
  return { ...values, h, gap };
}

export function rescue(i: number, replay: number) {
  const j = replay % 3;
  const x = [[1, -1, .8], [.5, -.5, .4], [0, -.5, -1.75]][i][j];
  const rope = i === 2 ? [1, .125, 3.375][j] : 0;
  const start = { x, h: i === 0 ? [.5, -.5, -.5][j] : i === 1 ? -x : 0, plan: +(i !== 0), quadratic: 0, hasPin: 0, pin: 0 };
  const fits = (s: State) => {
    const { h, gap } = route(s);
    if (s.x !== x || s.quadratic) return false;
    if (i === 0) return h === start.h && Math.abs(gap) <= .15;
    if (i === 1) return Math.abs(h) >= 1 && Math.abs(gap) < 1e-9;
    return !!s.plan && Math.abs(gap - rope) < 1e-9;
  };
  return { rope, start, fits };
}
