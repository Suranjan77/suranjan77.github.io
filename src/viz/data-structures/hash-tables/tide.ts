import { lookUp, parcels, shelfFor, stock, totals } from "./model";

export const digits = (n: number) => String(n).padStart(4, "0");
export function search(code: string, times: number) {
  const all = stock(parcels, times), shelf = shelfFor(code, times);
  const sums = totals(code, times), row = all[shelf];
  return { all, shelf, sums, row, fullest: Math.max(...all.map(r => r.length)), ...lookUp(code, row) };
}

export function order(i: number, replay: number) {
  const turn = replay % 4;
  const limit = [2, 3, 4, 3][turn];
  const code = [[5410, 5311, 2530, 2341], [1900, 1009, 3700, 9010], [5410, 1234, 19, 4321]][i][turn];
  const start = { code, times: i === 2 ? [2, 3, 10, 2][turn] : 1 };
  function done(query: string, times: number, picked: number | null) {
    const result = search(query, times);
    if (i === 0) return result.fullest <= limit && result.found;
    if (i === 1) return result.read === 0;
    return picked === result.shelf && result.found;
  }
  return { start, done, limit };
}

export function wheelInput(phone: boolean, code: number, times: number, read: number, won: boolean, aimed: number, run: number, grip = 0) {
  const { all, shelf, sums } = search(digits(code), times);
  const slots = parcels.map(p => {
    const bay = shelfFor(p, times);
    return 10 * bay + all[bay].indexOf(p);
  });
  return [+phone, code, times, read, +won, aimed, run, ...parcels.map(Number), ...sums, shelf, ...slots, grip];
}

/** Signed tooth travel across the angular seam, for a ten-tooth crank. */
export function teeth(from: number, to: number) {
  const delta = to - from;
  return Math.atan2(Math.sin(delta), Math.cos(delta)) * 5 / Math.PI;
}
