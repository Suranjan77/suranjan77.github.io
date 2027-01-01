import { scoreTips } from "./scores";

export function flight(round: number, replay: number) {
  const cls = (round + 1 + replay) % 2;
  const sep = round === 2 ? 1 : 2;
  const target = (cls ? 1 : -1) * [[2, 4], [8, 6], [3, 2, 4, 1]][round][replay % (round === 2 ? 4 : 2)];
  const start = { cls, sep, y: 0, g: 0, sample: 0 };
  const lands = (g: number) => Math.abs(scoreTips(0, sep, 1, cls, g).combined - target) < 1e-8;
  return { start, target, lands };
}
