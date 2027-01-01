import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { bottom, error, methods, replay } from "./experiment";
import { challenge, picture } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/gradient-descent-optimisers.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

describe("the three snow tracks", () => {
  for (const small of [false, true]) for (const [count, rate] of [[0, .4], [6, .4], [60, .1], [60, 2], [17, 1.3], [16, 2]]) {
    it(`uses the same horizontal and vertical units at ${count}, rate ${rate}, phone ${small}`, () => {
      const marks = marksOf(world().frame([...picture({ count, rate, selected: 1 }, small, null, 0, false, true), ...view], .016));
      expect(marks[0].v).toBeCloseTo(bottom, 5);
      methods.forEach((m, i) => {
        const x = replay(m, count, rate).at(-1)!.at;
        const [ball, snow, base] = marks.slice(1 + i * 3);
        expect(ball.v).toBeCloseTo(x, 5);
        expect((ball.x - marks[10].x) / base.v).toBeCloseTo(x, 4);
        expect(snow.v).toBeCloseTo(error(x), 5);
        expect((snow.y - base.y - 26) / (small ? 26 : 39)).toBeCloseTo(error(0) - error(x), 4);
      });
    });
  }
  it("lands on every step and comes to rest", () => {
    const w = world();
    const frame = (count: number) => w.frame([...picture({ count, selected: 1, rate: .4 }, false, null, 0, false, false), ...view], 1 / 60);
    frame(0);
    let seen = 0;
    for (let k = 0; k < 180; k++) {
      const ink = frame(10);
      const tick = Math.floor(marksOf(ink)[10].v);
      expect(tick - seen).toBeLessThanOrEqual(1);
      seen = tick;
      if (!ink[3]) break;
    }
    expect(seen).toBe(10);
    expect(frame(10)[3]).toBe(0);
  });
  it("each start misses and each replay can be won using its available controls", () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) {
      const { initial, won, turns } = challenge(i, r);
      expect(won(initial)).toBe(false);
      const wins = Array.from({ length: i === 2 ? 3 : 20 }, (_, k) => won({ ...initial, ...(
        i === 0 ? { count: k + 1 } : i === 1 ? { rate: (k + 1) / 10 } : { count: turns, selected: k }
      ) }));
      expect(wins).toContain(true);
      if (i === 2) expect(wins.filter(Boolean)).toHaveLength(1);
    }
  });
});
