import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { parcels, shelfFor } from "./model";
import { digits, order, search, wheelInput } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/hash-tables.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [false, true]) {
  for (const [code, times] of [[5410, 1], [5410, 2], [1900, 1], [5000, 2], [9999, 10], [0, 1], [19, 7], [5, 1], [9721, 10]]) {
    it(`sorts the whole stock and reads ${digits(code)} at ×${times}, phone ${phone}`, () => {
      const { row, shelf, all, sums, read } = search(digits(code), times);
      const marks = marksOf(world().frame([...wheelInput(phone, code, times, read, false, -1, 0), ...view], 0));
      sums.forEach((sum, j) => expect(marks[1 + j * 2].v).toBe(sum));
      const hub = marks[9], stop = marks[10 + shelf];
      expect(stop.x).toBeCloseTo(hub.x);
      expect(stop.y).toBeGreaterThan(hub.y);
      expect(marks[32].v).toBe(read ? +row[read - 1] : -1);
      parcels.forEach((p, i) => {
        const j = shelfFor(p, times), order = all[j].indexOf(p);
        const box = marks[20 + i];
        expect(box.v).toBe(j * 10 + order);
        expect(box.x).toBeCloseTo(marks[10 + j].x);
        expect(box.y).toBeLessThan(marks[10 + j].y);
        expect(box.y).toBeGreaterThan(phone ? 136 : 4);
      });
    });
  }
}
it("turns through every total and reads the stack in arrival order", () => {
  const w = world(), path = new Set<number>(), seen = new Set<number>();
  const frame = (run: number) => w.frame([...wheelInput(false, 5410, 1, 8, false, -1, run), ...view], .016);
  frame(0);
  for (let i = 0; i < 245; i++) {
    const marks = marksOf(frame(1));
    path.add(marks[9].v);
    if (marks[32].v >= 0) seen.add(marks[32].v);
  }
  expect([...path]).toEqual([1, 2, 3, 4]);
  expect([...seen]).toEqual(parcels.slice(0, 8).map(Number));
  expect(frame(1)[3]).toBe(0);
});
it("each order starts unsolved and has a reachable answer", () => {
  for (let replay = 0; replay < 4; replay++) for (const i of [0, 1, 2]) {
    const { start, done } = order(i, replay);
    const code = digits(start.code);
    expect(done(code, start.times, null)).toBe(false);
    if (i === 2) expect(done(code, start.times, 0)).toBe(false);
    const solved = Array.from({ length: 10 }, (_, j) => done(i === 1 ? code.slice(0, 3) + j : code, i === 0 ? j + 1 : start.times, i === 2 ? j : null));
    expect(solved).toContain(true);
  }
});
