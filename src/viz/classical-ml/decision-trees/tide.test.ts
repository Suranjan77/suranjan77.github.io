import { describe, expect, it } from "vitest";
import { trayPoints, treePoints, xorPoints } from "./model";
import { readExperiment } from "@/viz/kit/experimentState";
import { trays, initial, orchard, cleared, target } from "./tide";

import { readFileSync } from "node:fs";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/decision-trees.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

describe("decision tree trays", () => {
  it("keeps full-width cut gaps and normalised area comparable at both sizes", () => {
    for (const narrow of [false, true]) {
      const tray = trays(trayPoints, [0, 1, 2, 3], 0, narrow);
      expect(tray.order).toEqual([0, 1, 2, 3]);
      expect(tray.width * 3 / 4 * tray.height(4 / 9) / (tray.width * tray.height(1))).toBeCloseTo(1 / 3);
    }
  });

  it("uses one gap for equal xor values and clamps nearest gaps at both ends", () => {
    const xor = trays(xorPoints, [0, 1, 2, 3], 0, false);
    expect(xor.stops).toHaveLength(1);

    const tree = trays(treePoints, treePoints.map((_, i) => i), 0, false);
    expect(tree.nearest(-1e6)).toBe(0);
    expect(tree.nearest(1e6)).toBe(tree.stops.length - 1);
  });

  it("rescales a refocused subset across the available width", () => {
    for (const narrow of [false, true]) {
      const full = trays(treePoints, treePoints.map((_, i) => i), 0, narrow);
      const subset = trays(treePoints, [0, 1, 2, 3], 0, narrow);
      expect(subset.width).toBe(full.width);
      expect(subset.stops[0]).toBeCloseTo(subset.left + subset.unit);
      expect(subset.stops.at(-1)).toBeCloseTo(subset.left + 3 * subset.unit);
    }
  });
});

const start = readExperiment(initial, [], new URLSearchParams());
it("keeps volume while joining and reads the weighted Gini at rest", () => {
  for (const narrow of [true, false]) for (const [data, axis, candidate] of [[0, 0, 5], [0, 1, 3], [0, 0, 10], [1, 0, 0], [2, 1, 0], [1, 0, 2]]) {
    const { focus, days, split: pair, feature } = orchard({ ...start, data, axis, candidate });
    const { left, unit, height, order } = trays(days, focus.ids, feature, narrow);
    const w = world(), cut = pair!.left.length, share = cut / order.length;
    for (let j = 0; j <= 70; j++) {
      const ink = w.frame([+narrow, left, unit, height(1), +!!j, cut, -1, 0, ...order.map(i => days[i].c), ...view], .02);
      const [gate, original, a, b, base] = marksOf(ink);
      expect(gate.x).toBeCloseTo(left + unit * cut, 3);
      expect(original.v).toBeCloseTo(pair!.parent);
      expect((base.y - a.y) * share + (base.y - b.y) * (1 - share)).toBeCloseTo(height(pair!.parent - pair!.gain), 3);
      if (!j) expect(a.v).toBeCloseTo(pair!.leftImpurity);
      if (j === 70) { expect(a.y).toEqual(b.y); expect(ink[3]).toBe(0); }
    }
  }
});

it("starts dry of wins and has a solution for each replay", () => {
  for (const replay of [0, 1]) for (const i of [0, 1, 2]) {
    const s = { ...start, ...target(i, replay).start };
    expect(cleared(i, replay, s, false)).toBe(false);
    expect(cleared(i, replay, s, true)).toBe(false);
    const child = i === 1 ? { s1: s.axis * 16 + 1, node: 2, axis: 1 - s.axis } : {};
    expect(orchard(s).choices.some((_, candidate) => cleared(i, replay, { ...s, ...child, candidate }, true))).toBe(true);
  }
});
