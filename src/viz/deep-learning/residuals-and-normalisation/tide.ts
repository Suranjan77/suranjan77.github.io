import { compareBlocks, type Features } from "./block";

export type State = { layout: number; gain: number; channel: number; constant: number };
export function locks(state: State) {
  const x: Features = state.constant ? [2, 2, 2] : [1, 2, 3];
  const { pre, post } = compareBlocks(x, state.gain);
  return { x, pre, post, active: state.layout ? post : pre };
}

export function garden(state: State, replay: number, opened: boolean) {
  const { active } = locks(state);
  const base = { layout: 1, gain: 0, channel: [1, 0, 2][replay % 3], constant: 0 };
  const task = [
    { channel: 2, layout: 0, gain: 1 }, { channel: 0, layout: 0, gain: -1 },
    { channel: 1, layout: 1, gain: 1 }, { channel: 1, layout: 1, gain: -1 },
  ][replay % 4];
  const target = locks({ ...base, ...task }).active.output[task.channel];
  const hit = (i: number, y: number) => Math.abs(active.output[i] - y) < 1e-7;
  return [
    { start: base, target: base.channel + 1, won: hit(base.channel, base.channel + 1) },
    { start: { ...base, layout: 0, constant: replay % 2 }, target: 0, won: active.output.every(y => Math.abs(y) < 1e-7) },
    { start: { ...base, channel: task.channel, layout: 0 }, target, won: opened && hit(task.channel, target) },
  ];
}
