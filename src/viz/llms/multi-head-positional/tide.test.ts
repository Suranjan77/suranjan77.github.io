import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { locks, parts, readers } from "./tide";

const program = new WebAssembly.Module(readFileSync("public/tidefall/lessons/multi-head-positional.wasm"));
const scene = () => run(new WebAssembly.Instance(program).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("constrains each catch to the key projection in either layout", () => {
  const world = scene();
  for (const [shift, gap, rope, projection] of [[0, 1, 1, 0], [8, 6, 1, 1], [3, 0, 0, 1], [5, 3, 1, 1]]) {
    const heads = readers(shift, gap, rope, projection);
    for (const small of [0, 1]) for (let word = 0; word < 4; word++) {
      world.reset();
      const marks = marksOf(world.frame([small, 0, gap, word, ...parts(word, shift, gap, rope, projection, heads), ...view], .016));
      heads.forEach((h, i) => {
        const [shoe, pin, , hub] = marks.slice(4 * i);
        const unit = (small ? 76 : 138) * .35;
        expect(shoe.v).toBeCloseTo(h.dots[word]);
        expect(shoe.x - hub.x).toBeCloseTo(unit * h.dots[word] * h.q[0] / 4);
        expect(pin.x - hub.x).toBeCloseTo(unit * h.keys[word][0]);
        expect(pin.y - hub.y - .16 * 30).toBeCloseTo(-unit * h.keys[word][1]);
      });
    }
  }
});
it("turns the query and key in step, including during the swing", () => {
  const world = scene();
  const frame = (shift: number) => world.frame([0, 0, 1, 1, ...parts(1, shift, 1, 1, 0, readers(0, 1)), 0, ...view], 1 / 60);
  frame(0);
  for (let i = 0; i < 120; i++) {
    const marks = marksOf(frame(1));
    expect(marks[0].v).toBeCloseTo(4);
    expect(marks[4].v).toBeCloseTo(-2);
  }
  expect(frame(1)[3]).toBe(0);
});

it("starts closed and can open on every replay", () => {
  for (const replay of [0, 1, 2, 3]) locks(0, 1, replay).forEach(({ start }, i) => {
    expect(locks(start.shift, start.gap, replay)[i].won).toBe(false);
    expect(Array.from({ length: 7 }, (_, n) => locks(i === 1 ? n : start.shift, i === 1 ? start.gap : n, replay)[i].won).some(Boolean)).toBe(true);
  });
});
