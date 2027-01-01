import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/backpropagation.wasm"));
function scene(input: number[]) {
  const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
  return marksOf(world.frame([...input, 0, 0, 1000, 500], .016));
}
import { nudgeOne } from "./trace";
import { bells } from "./tide";

test("each winding and its torque use the same drum", () => {
  for (const small of [0, 1]) for (const [w, delta] of [[1, .1], [-2, -.1], [2, .1], [-.005, .01], [.813, -.067], [0, 0]]) {
    for (const pick of [0, 1, 2] as const) {
      const { loss } = nudgeOne(w, pick, delta);
      const [hub, a, left, first, b, right, second, hammer, bell, floor] = scene([small, w, delta, pick, 1, loss, 0, 0]);
      expect(hammer.v).toBeCloseTo(loss, 6);
      expect(bell.v).toBeCloseTo(first.v + second.v, 5);
      for (const [drum, pin, base] of [[a, left, first], [b, right, second]]) {
        expect(pin.v).toBeCloseTo(drum.v * hub.v, 5);
        expect(base.v).toBeCloseTo(pin.v * drum.v, 5);
        expect(base.y - pin.y - 56).toBeCloseTo(pin.v * (small ? 41 : 47), 3);
      }
      expect(floor.y - (small ? 20 : 36) + 2.4 - hammer.y).toBeCloseTo(loss * floor.v, 3);
    }
  }
});

test("each bell can be struck, and none rings at the start", () => {
  for (let r = 0; r < 8; r++) {
    bells({ w: 1, pick: 0, delta: 0 }, r, false).forEach(({ start }, i) => {
      expect(bells(start, r, false)[i].won).toBe(false);
      const attempt = i === 0 ? { w: start.w - .1 * nudgeOne(start.w, 0, 0).now.gradient }
        : i === 1 ? { pick: r % 2 ? 1 : 2 } : { delta: [-.06, -.1, -.04, -.08][r % 4] };
      const { w, delta, pick } = { ...start, ...attempt };
      const { target, won } = bells({ w, delta, pick }, r, true)[i];
      expect(won).toBe(true);
      for (const small of [0, 1]) {
        const [, , , , , , , hammer, lip] = scene([small, w, delta, pick, +(i > 0), target, 1, i + 1]);
        expect(hammer.y).toBeCloseTo(lip.y, 3);
        if (i === 2) {
          const before = scene([small, w, delta, pick, 0, target, 0, 3]);
          expect((hammer.y - before[7].y) / before[9].v).toBeCloseTo([.3, .5, .2, .4][r % 4], 4);
        }
      }
      if (i > 0) expect(bells(start, r, true)[i].won).toBe(false);
    });
  }
});


test("the label follows the shaft throughout a training step", () => {
  const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
  const frame = (w: number) => world.frame([0, w, -.1, 0, 0, .625, 0, 1, 0, 0, 1000, 500], 1 / 60);
  frame(1);
  let ink = frame(.5);
  for (let k = 0; k < 120 && ink[3]; k++) {
    const marks = marksOf(ink);
    expect(marks[10].v).toBeCloseTo(marks[2].v, 5);
    expect(marks[10].v * 2).toBeCloseTo(marks[5].v, 5);
    ink = frame(.5);
  }
  expect(ink[3]).toBe(0);
  expect(marksOf(ink)[7].v).toBeCloseTo(.625);
});
