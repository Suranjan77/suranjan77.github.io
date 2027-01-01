import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { moveCard, total } from "./model";
import { job, machine, ordered, sorts } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/sorting.wasm"));
it("places all three copies after the chosen pass and charges for every actual check", () => {
  for (const phone of [true, false]) for (const deck of ["47281536", "12345678", "87654321", "23456781", "81234567", "26385417"]) {
    const cards = [...deck].map(Number);
    const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
    for (const pass of [0, 1, 3, 7]) {
      world.reset();
      const m = marksOf(world.frame([...machine(cards, pass, 0, 0, phone, false, 1), 0, 0, 1000, 500], .016));
      sorts(cards).forEach((row, j) => {
        const base = 8 + 10 * j, expected = pass ? row[pass - 1].cards : cards;
        expect(m[base].v).toBe(total(row));
        expect(m[base + 1].v).toBe(total(row.slice(0, pass)));
        expect(m.slice(base + 2, base + 10).sort((a, b) => a.x - b.x).map(x => x.v)).toEqual(expected);
        row.forEach(r => {
          expect(r.checks).toHaveLength(r.compares);
          for (const { before, pair } of r.checks) {
            expect(before.toSorted()).toEqual(ordered);
            expect(pair[0]).not.toBe(pair[1]);
          }
        });
      });
    }
  }
});

it("runs to rest with no more than 28 checks and a real stopping comparison", () => {
  const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
  const cards = moveCard(ordered, 0, 7);
  const frame = (run: number) => world.frame([...machine(cards, run ? 7 : 0, 0, run, false, false, 1), 0, 0, 1000, 500], .016);
  frame(0);
  let ink = frame(1);
  expect(ink[3]).toBe(1);
  for (let i = 0; i < 250 && ink[3]; i++) ink = frame(1);
  expect(ink[3]).toBe(0);
  expect([9, 19, 29].map(i => marksOf(ink)[i].v)).toEqual([13, 28, 28]);
  const [insert, , bubble] = sorts(ordered);
  expect(insert[6].checks[0].pair).toEqual([7, 8]);
  expect(bubble[1].checks).toEqual([]);
});

it("every job starts unsolved and has a legal one-card solution", () => {
  for (let replay = 0; replay < 12; replay++) for (let round = 0; round < 3; round++) {
    const { start, won, card } = job(replay, round);
    expect(won(start, round === 2 ? 0 : 7)).toBe(false);
    expect(ordered.some(k => won(moveCard(start, round ? 0 : start.indexOf(card), k - 1), 7))).toBe(true);
    if (round === 2) expect(won(start, 7)).toBe(false);
  }
});
