import { describe, expect, it } from "vitest";
import { pockets, sheet } from "./tide-counting";
import { traysState, type Pair, type Put } from "./model";

describe("tray comparisons by pair", () => {
  it.each([4, 8, 16, 32])("counts every possible pair once for %i cards", n => {
    const rows = pockets(n, []);
    expect(rows).toHaveLength(n * (n - 1) / 2);
    expect(rows.map(({ a, b }) => [a, b])).toEqual(
      Array.from({ length: n }, (_, b) => Array.from({ length: b }, (_, a) => [a, b])).flat(),
    );
    expect(rows.every(({ hits, apart }) => hits === 0 && !apart)).toBe(true);
    const { x, y, dx, dy, height } = sheet(n);
    expect(x(0) - dx / 2).toBeGreaterThan(0);
    expect(x(n - 2) + dx / 2).toBeLessThan(360);
    expect(y(1) - dy / 2).toBeGreaterThan(0);
    expect(y(n - 1) + dy / 2).toBeLessThan(height);
  });

  it("doubling adds n squared cross pairs and another triangle", () => {
    for (const half of [4, 8, 16]) {
      expect(pockets(half * 2, []).length - pockets(half, []).length).toBe(half * half + half * (half - 1) / 2);
    }
  });

  it("counts reversed repeats, ignores self comparisons, and marks only placed cards in different trays apart", () => {
    const compared: Pair[] = [[0, 1], [1, 0], [2, 2], [2, 3]];
    const puts: Put[] = [{ card: 0, tray: 1 }, { card: 1, tray: 1 }, { card: 2, tray: 2 }];
    expect(pockets(4, compared, puts)).toEqual([
      { a: 0, b: 1, hits: 2, apart: false },
      { a: 0, b: 2, hits: 0, apart: true },
      { a: 1, b: 2, hits: 0, apart: true },
      { a: 0, b: 3, hits: 0, apart: false },
      { a: 1, b: 3, hits: 0, apart: false },
      { a: 2, b: 3, hits: 1, apart: false },
    ]);
  });

  it("keeps unplaced cards open when a match stops the tray search early", () => {
    const numbers = [8, 7, 7, 10];
    const puts: Put[] = [
      { card: 0, tray: 0 }, { card: 2, tray: 1 }, { card: 1, tray: 1 },
    ];
    const state = traysState(numbers, puts, 2);
    expect(state.found).toEqual([2, 1]);
    expect(state.compared).toEqual([[2, 1]]);
    expect(pockets(numbers.length, state.compared, puts)).toEqual([
      { a: 0, b: 1, hits: 0, apart: true },
      { a: 0, b: 2, hits: 0, apart: true },
      { a: 1, b: 2, hits: 1, apart: false },
      { a: 0, b: 3, hits: 0, apart: false },
      { a: 1, b: 3, hits: 0, apart: false },
      { a: 2, b: 3, hits: 0, apart: false },
    ]);
  });

  it("separates a matching pair put into different trays", () => {
    const puts = [{ card: 0, tray: 7 }, { card: 1, tray: 3 }];
    const state = traysState([47, 47], puts);
    expect(state.found).toBeNull();
    expect(pockets(2, state.compared, puts)).toEqual([{ a: 0, b: 1, hits: 0, apart: true }]);
  });
});
