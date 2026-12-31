import type { Day } from "./world";

/** Where every parcel stands: x, y and z for each, and the shelves' own places on the floor. */
export type Floor = {
  width: number; depth: number; height: number; at: Float32Array;
  pads: { x: number; z: number; w: number; d: number }[];
};
const ACROSS = 1.25;
const AISLE = 1.35;
const LAYER = 0.86;

/** One row, folded so that it fits the floor. `order` lists the parcels as they stand. */
export function rowFloor(order: ArrayLike<number>, count = order.length): Floor {
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * ACROSS)));
  const lines = Math.max(1, Math.ceil(count / cols));
  const at = new Float32Array(count * 3);
  for (let i = 0; i < order.length; i++) {
    const p = order[i] * 3;
    at[p] = (i % cols) + 0.5;
    at[p + 2] = (Math.floor(i / cols) + 0.5) * AISLE;
  }
  return { width: cols, depth: lines * AISLE, height: 1, at, pads: [] };
}

/** Shelves on a grid. A shelf with more than its share is stacked up, so that a crowded one can be seen. */
export function shelfFloor(shelfOf: ArrayLike<number>, shelves: number, room = Math.ceil(shelfOf.length / shelves)): Floor {
  const w = Math.max(1, Math.ceil(Math.sqrt(room))), d = Math.max(1, Math.ceil(room / w));
  const gap = 0.35 + 0.12 * w;
  const cols = Math.ceil(Math.sqrt((shelves * ACROSS * (d + gap)) / (w + gap))), lines = Math.ceil(shelves / cols);
  const width = cols * (w + gap), depth = lines * (d + gap);
  const load = new Uint32Array(shelves), at = new Float32Array(shelfOf.length * 3);
  let layers = 1;
  const place = (s: number) => ({ x: (s % cols) * (w + gap) + gap / 2, z: Math.floor(s / cols) * (d + gap) + gap / 2 });
  for (let i = 0; i < shelfOf.length; i++) {
    const s = shelfOf[i], k = load[s]++, { x, z } = place(s), layer = Math.floor(k / (w * d));
    layers = Math.max(layers, layer + 1);
    at[i * 3] = x + (k % w) + 0.5;
    at[i * 3 + 1] = layer;
    at[i * 3 + 2] = z + (Math.floor(k / w) % d) + 0.5;
  }
  // a very tall stack is drawn flatter, so that it stays in the picture
  const layer = Math.min(LAYER, (0.45 * (width + depth)) / layers);
  for (let i = 1; i < at.length; i += 3) at[i] *= layer;
  return {
    width, depth, height: layers * layer, at,
    pads: Array.from({ length: shelves }, (_, s) => ({ ...place(s), w, d })),
  };
}

/** A few long shelves, one parcel deep, in two blocks. There is room for a sign at the near end of each. */
export function longShelves(shelfOf: ArrayLike<number>, shelves: number): Floor {
  const load = new Array<number>(shelves).fill(0), at = new Float32Array(shelfOf.length * 3);
  let long = 1;
  for (let i = 0; i < shelfOf.length; i++) long = Math.max(long, ++load[shelfOf[i]]);
  load.fill(0);
  const lines = Math.ceil(shelves / 2), pitch = 1.65, across = long + 1.3;
  const pads = Array.from({ length: shelves }, (_, s) => ({ x: Math.floor(s / lines) * across + 1.1, z: (s % lines) * pitch + 0.3, w: long, d: 1 }));
  for (let i = 0; i < shelfOf.length; i++) {
    const { x, z } = pads[shelfOf[i]];
    at[i * 3] = x + load[shelfOf[i]]++ + 0.5;
    at[i * 3 + 2] = z + 0.5;
  }
  return { width: 2 * across, depth: lines * pitch, height: 1, at, pads };
}

/** The parcels in number order, with those that have been put in place by step `t`. */
export function orderAt(day: Day, t: number): Uint32Array {
  const come = day.visits.filter((v) => v.kind === "deliver" && v.ends <= t).map((v) => v.first);
  // number and parcel in one key, because a list of plain numbers sorts many times faster
  const keys = new Float64Array(day.stock + come.length);
  for (let i = 0; i < day.stock; i++) keys[i] = day.numbers[i] * 2 ** 20 + i;
  come.forEach((p, i) => { keys[day.stock + i] = day.numbers[p] * 2 ** 20 + p; });
  return Uint32Array.from(keys.sort(), (key) => key % 2 ** 20);
}
export function floorAt(day: Day, t: number): Floor {
  if (day.shelfOf) return shelfFloor(day.shelfOf, day.shelves);
  if (day.method === "order") return rowFloor(orderAt(day, t), day.numbers.length);
  return rowFloor(Array.from({ length: day.numbers.length }, (_, i) => i));
}
