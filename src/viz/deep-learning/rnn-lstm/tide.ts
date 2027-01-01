import type { spec } from "./Explorer";
import { memoryTrace } from "./intervention";

export type State = Record<keyof typeof spec, number>;

export function round(i: number, replay: number) {
  const k = replay % 3, t = [3, 5, 2][k];
  const start = { t, f: i === 1 ? [.8, .9, .85][k] : i === 2 ? .5 : .8, mode: i === 2 ? 1 : 0 };
  const low = i === 0 ? 0 : i === 1 ? [.25, .5, .35][k] : [.2, .3, .45][k];
  const high = low + .05;
  function win({ f, mode, t: at }: State, sent: boolean) {
    const cells = memoryTrace(f, at, mode);
    if (!i) return cells[t].h === 0 && cells[t + 1].h > 0;
    return (i !== 2 || sent) && cells[7].c >= low && cells[7].c <= high;
  }
  return { start, low, high, win };
}
