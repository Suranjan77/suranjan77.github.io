import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { makeTree, nodePath } from "./model";
import { balanced, call, chimes, keys } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/search-trees.wasm"));
it("opens exactly the search path and stops at the right bell", () => {
  for (const phone of [false, true]) for (const order of [keys, keys.toReversed(), balanced, [], [3, 7, 1, 4, 6]]) {
    const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
    for (const look of order.length ? order : [0]) {
      const { gates } = chimes(order, look);
      const input = [+phone, look, 0, 0, ...gates.flat(), 0, 0, 1000, 500];
      let ink = world.frame(input, .016);
      for (let n = 0; n < 150 && ink[3]; n++) ink = world.frame(input, .016);
      expect(ink[3]).toBe(0);
      const marks = marksOf(ink);
      const path = nodePath(makeTree(order), look);
      expect(keys.filter(k => {
        const [n, a, b] = gates[k - 1];
        return n && look >= a && look <= b;
      }).sort((a, b) => gates[a - 1][0] - gates[b - 1][0])).toEqual(path);
      if (look) {
        expect(marks[14].x).toBe(marks[2 * look - 1].x);
        expect(marks[14].y).toBeCloseTo(60 + 54 * path.length - 23 + .22 * 34, 4);
      } else expect(marks).toHaveLength(14);
    }
  }
});
it("every replay needs a move and can be won", () => {
  for (let replay = 0; replay < 6; replay++) for (let round = 0; round < 3; round++) {
    const { start, won, target, load } = call(replay, round);
    expect(won(start, start.at(-1) ?? 0)).toBe(false);
    expect(keys.some(k => won(round === 0 ? start : round === 1 ? balanced : load(k), target))).toBe(true);
    if (round === 2) expect(won(load(target), target)).toBe(false);
  }
});
