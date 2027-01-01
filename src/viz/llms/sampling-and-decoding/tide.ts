import { contexts, sample, type Settings } from "./experiment";

export function orders(replay: number) {
  const i = replay % 3;
  return [
    { draw: [.6, .85, .42][i], word: [1, 3, 3][i], threads: 5 },
    { draw: [.6, .57, .61][i], word: 1, threads: 2 },
    { draw: [.85, .91, .58][i], word: [3, 0, 1][i], threads: [3, 4, 2][i] },
  ];
}

export function catches(settings: Settings, order: ReturnType<typeof orders>[number]) {
  const cloth = sample(contexts[0], settings);
  return settings.draw === order.draw && !cloth.greedy && cloth.selected.index === order.word &&
    cloth.rows.filter(r => r.allowed).length === order.threads;
}

export function input(phone: boolean, masses: number[], settings: Settings, aim: number, won: boolean, fired: boolean) {
  const { rows, selected, greedy, kept } = sample(masses, settings);
  return [+phone, settings.draw, aim, kept, +greedy, selected.index, +won, +fired,
    ...rows.flatMap(r => [r.index, r.top, r.bottom, +r.allowed])];
}
