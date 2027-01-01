import type { Cell } from "@/viz/kit/paint/atlas";

/** Someone on the road, as the Blood world keeps them. `gone` is the way walked so far. */
export type Walker = { x: number; y: number; dx: number; dy: number; gone: number; seed: number; moving: boolean };
// Market woman, librarian, baker's boy, miller, girl, guard: the way one whole cycle of steps covers.
const strides = [43, 34.5, 56, 43, 47.4, 51.7];
const cell = [168, 192], figure = 96 / 156, sole = 180;
const rows = new Map<number, number>();

/** The picture for a walker: which person, from which side, and which moment of the step. */
export function walkerCel({ dx, dy, gone, seed, moving }: Walker) {
  // Neighbours have neighbouring numbers, so six different people come before the first repeats.
  const who = Math.floor(seed) % 6;
  // A road bends all the time. A walker turns only when the new direction is clear.
  const before = rows.get(seed) ?? 0, side = Math.abs(dx), deep = Math.abs(dy);
  const row = side < 6 && deep < 6 ? before : side > deep * (before ? 1.35 : .75) ? 0 : dy < 0 ? 2 : 1;
  if (rows.size > 400) rows.clear();
  rows.set(seed, row);
  const step = moving ? Math.floor(gone / (strides[who] * 96 / 84 * (row ? .85 : 1)) * 8 + seed) % 8 : 2;
  return {
    who, row, step,
    cel: ["vast/folk", step / 8, (who * 3 + row) / 18, 1 / 8, 1 / 18] as Cell,
    w: cell[0] * figure * (row || dx >= 0 ? 1 : -1), h: cell[1] * figure, up: (sole - cell[1] / 2) * figure,
  };
}
