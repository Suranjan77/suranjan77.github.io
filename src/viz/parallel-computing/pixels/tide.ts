import { cacheReads, pixelOrder } from "./model";

export function walk(columns: number, read: number) {
  const order = pixelOrder(4, 4, !!columns);
  const reads = cacheReads(order.slice(0, read), 4);
  return { order, reads, trips: reads.filter(r => !r.hit).length };
}

export const routes = (replay: number) => [
  { read: 0, columns: 0, target: [4, 3, 2][replay % 3], budget: 1 },
  { read: 5, columns: 1, target: [16, 12, 8][replay % 3], budget: 4 - replay % 3 },
  { read: 0, columns: replay % 2, target: [9, 6, 13, 11][replay % 4], budget: 0 },
];
