import { levels, makeTree, nodePath } from "./model";

export const keys = [1, 2, 3, 4, 5, 6, 7];
export const clock = (k: number) => String([5, 6, 8, 9, 12, 15, 18][k - 1]).padStart(2, "0") + ":00";
export const encode = (order: number[]) => Number(order.join(""));
export const balanced = [4, 2, 6, 1, 3, 5, 7];

export function chimes(order: number[], look: number) {
  const root = makeTree(order), path = look ? nodePath(root, look) : [];
  const gates = keys.map(k => {
    if (!order.includes(k)) return [0, 0, 0];
    const route = nodePath(root, k);
    return [route.length, Math.max(0, ...route.filter(v => v < k)) + 1, Math.min(8, ...route.filter(v => v > k)) - 1];
  });
  return { path, gates, deep: levels(root) };
}

export function call(replay: number, round: number) {
  const queue = replay % 2 ? keys.toReversed() : keys;
  const target = round === 0 ? queue[1 + replay % 3] : queue[6 - (round === 2 ? Math.floor(replay / 2) % 3 : 0)];
  const start = round === 2 ? [] : queue;
  const load = (first: number) => [first, ...queue.filter(k => k !== first)];
  const won = (order: number[], look: number) => {
    const { path, deep } = chimes(order, look);
    return order.length === 7 && look === target && (round === 0 || (round === 1 ? deep === 3 : path.length === 2));
  };
  return { start, target, queue, load, won };
}
