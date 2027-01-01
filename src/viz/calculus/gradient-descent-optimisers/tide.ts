import { bottom, methods, replay, start, step } from "./experiment";

export type State = { selected: number; count: number; rate: number };

export function race({ selected, count, rate }: State) {
  const runs = methods.map(m => replay(m, count, rate));
  const now = runs[selected].at(-1)!;
  const next = step(methods[selected], now, rate);
  const cleared = step(methods[selected], { ...start, at: now.at }, rate);
  return { runs, now, next, cleared };
}

export function challenge(round: number, replayIndex: number) {
  const i = replayIndex % 4;
  const turns = [0, [8, 6, 7, 10][i], [21, 8, 14, 22][i]][round];
  const rate = round === 2 ? [.4, .5, .6, .6][i] : round === 1 ? 2 : .4;
  const initial = { count: round === 2 ? turns - 1 : turns, selected: round === 1 ? 1 : 0, rate };
  const target = round ? bottom : [1.2, 1.6, 2, 1.4][i], width = round ? .45 : .17;
  function won(state: State) {
    if (round && state.count !== turns || round !== 2 && state.selected !== initial.selected) return false;
    if (round !== 1 && state.rate !== rate) return false;
    const { now } = race(state);
    return now.time === state.count && Math.abs(now.at - target) <= width;
  }
  return { target, width, initial, turns, won };
}

export function picture(state: State, small: boolean, round: number | null, replayIndex: number, won: boolean, compare: boolean) {
  const { runs, next, cleared } = race(state);
  const { target, width } = challenge(round ?? 1, replayIndex);
  return [+small, state.count, state.rate, state.selected, target, width, +won,
    ...runs.flatMap(run => Array.from({ length: state.count + 1 }, (_, t) => run[Math.min(t, run.length - 1)].at)),
    +compare, next.next.at, next.kept, cleared.next.at];
}
