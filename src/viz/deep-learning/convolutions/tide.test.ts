import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { machine, rounds } from "./tide";

function scene() {
  const bytes = readFileSync("public/tidefall/lessons/convolutions.wasm");
  const world = run(new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Exports);
  return (input: number[]) => {
    const values = [...input, 0, 0, 1000, 500];
    let ink = world.frame(values, .016);
    for (let i = 0; ink[3] && i < 125; i++) ink = world.frame(values, .016);
    expect(ink[3]).toBe(0);
    return marksOf(ink);
  };
}

test("ink in each window turns the needle one signed notch, even on skipped patches", () => {
  const start = rounds(0)[0].start;
  for (const small of [false, true]) {
    const draw = scene();
    for (const change of [{ c: 1 }, { c: 1, rotation: 2 }, { r: -1, c: -1, pad: 1 }, { r: 5, c: 5, pad: 1, brush: 2 ** 49 - 1 },
      { c: 1, stride: 2 }, { r: 3, c: 4, rotation: 3, brush: 2 ** 40 + 128 }]) {
      const m = machine({ ...start, ...change }), marks = draw(m.input(small, false, false, 8));
      expect(marks.slice(1, 10).map(p => p.v || 0)).toEqual(m.products.map(v => v || 0));
      const [tip, pivot, origin] = marks.slice(10);
      expect(tip.v).toBe(m.sum);
      expect(Math.atan2(tip.x - pivot.x, pivot.y - tip.y)).toBeCloseTo(.42 * m.sum, 5);
      expect(origin.v).toBe(+m.live);
    }
  }
});

test("each gong can be struck from a different starting score", () => {
  for (let k = 0; k < 3; k++) rounds(k).forEach(({ start, win }, i) => {
    expect(win(start, true)).toBe(false);
    const solution = [0, 1, 2, 3].flatMap(rotation => machine(start).sites.map(({ r, c }) => ({ ...start, rotation, r, c }))).find(s => win(s, true));
    expect(solution).toBeDefined();
    expect(win(solution!, false)).toBe(i !== 2);
  });
});
