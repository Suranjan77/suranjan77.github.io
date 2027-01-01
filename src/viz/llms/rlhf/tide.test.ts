import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { hoops, shrine, winds } from "./tide";

const program = new WebAssembly.Module(readFileSync("public/tidefall/lessons/rlhf.wasm"));
const scene = () => run(new WebAssembly.Instance(program).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

const start = { a: .8, share: .6, beta: 1, reward: 1, free: 0, adopted: 0, oldReward: 1, oldBeta: 1 };

it("balances opposing pressures and cuts the silk to the three chances", () => {
  const world = scene();
  for (const small of [false, true]) for (const patch of [{ free: 1 }, {}, { beta: 2 }, { a: 1, beta: 0 }, { a: 0, share: 0, beta: 4, reward: 2 },
  { a: .13, share: .71, beta: 2.15, reward: -.5 }, { adopted: 1, oldBeta: .3, reward: -1 }, { free: 1, reward: 0, beta: 0 }]) {
    world.reset();
    const s = { ...start, ...patch }, { gain, cost, net, policy } = winds(s);
    const m = marksOf(world.frame([...shrine(s, small, 0, false), 0, ...view], .016));
    const scale = small ? 24 : 28;
    expect(m[0].v).toBeCloseTo(gain);
    expect((m[1].v / scale) ** 2).toBeCloseTo(Math.abs(gain));
    expect((m[3].v / scale) ** 2).toBeCloseTo(cost);
    expect(m[4].v).toBeCloseTo(net);
    expect((m[4].x - m[5].x) / (m[4].y - m[5].y + m[5].v)).toBeCloseTo(net / .2, 3);
    policy.forEach((p, i) => expect(m[i + 10].v).toBeCloseTo(p));
    expect(m[13].x).toBeCloseTo(m[10].x);
  }
});

it("reverses at the second tip and settles within two seconds", () => {
  const world = scene();
  const frame = (beta: number) => world.frame([...shrine({ ...start, beta }, false, 0, false), 0, ...view], 1 / 60);
  expect(marksOf(frame(1))[4].x).toBeGreaterThan(500);
  for (let i = 0; i < 119; i++) frame(2);
  const result = frame(2);
  expect(result[3]).toBe(0);
  expect(marksOf(result)[4].x).toBeLessThan(500);
});

it("starts outside every hoop, with a reachable winning range", () => {
  for (const replay of [0, 1, 2, 3]) hoops(start, replay).forEach(({ start: s }, i) => {
    expect(hoops(s, replay)[i].won).toBe(false);
    const choices = Array.from({ length: 101 }, (_, j) => hoops({ ...s, [i === 2 ? "share" : "a"]: j / 100 }, replay)[i].won);
    expect(choices.some(Boolean)).toBe(true);
    if (i === 2) {
      expect(choices[60]).toBe(true);
      expect(choices[0]).toBe(false);
    }
  });
});
