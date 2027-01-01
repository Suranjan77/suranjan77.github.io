import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dragon, facing, Order, rides, type Move, type Ride } from "./vastRide";

async function start(sail: (x: number, y: number) => boolean = () => true) {
  const bytes = readFileSync("public/tidefall/vast/ride.wasm");
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(new Uint8Array(bytes))));
  const frame = await rides(new AbortController().signal, sail);
  const idle: Move = { riding: 0, dx: 0, dy: 0, hard: false, still: false };
  return {
    once: (move: Partial<Move>, dt = 0) => frame({ ...idle, ...move }, dt),
    run(move: Partial<Move>, seconds: number, each?: (r: Ride) => void) {
      let r!: Ride;
      for (let i = 0; i < seconds * 60; i++) { r = frame({ ...idle, ...move }, 1 / 60); each?.(r); }
      return r;
    },
  };
}
afterEach(() => vi.unstubAllGlobals());
const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const ways = [[1, 0], [0, 1], [-1, 0], [0, -1], [.7, .7], [-.7, -.7]];

describe("the boat", () => {
  it("lies still until somebody steers", async () => {
    const r = await start();
    r.once({ order: Order.launch, x: 1000, y: 1000, extra: 2 });
    expect(r.run({ riding: 1 }, 4).boat).toMatchObject({ x: 1000, y: 1000, speed: 0 });
  });
  it.each(ways)("goes where it is steered (%s, %s), bow first, and drifts to a stop", async (dx, dy) => {
    const r = await start();
    r.once({ order: Order.launch, x: 5000, y: 5000, extra: 0 });
    const there = r.run({ riding: 1, dx, dy }, 4).boat;
    expect(((there.x - 5000) * dx + (there.y - 5000) * dy) / Math.hypot(dx, dy)).toBeGreaterThan(450);
    expect(off(there.heading, Math.atan2(dy, dx))).toBeLessThan(.06);
    const rest = r.run({ riding: 1 }, 5).boat;
    expect(rest.speed).toBe(0);
    expect(Math.hypot(rest.x - there.x, rest.y - there.y)).toBeLessThan(330);
  });
  it("never leaves the water", async () => {
    const sail = (x: number, y: number) => x < 1300 && y > 900;
    const r = await start(sail);
    r.once({ order: Order.launch, x: 1100, y: 1000, extra: 0 });
    for (const [dx, dy] of ways) r.run({ riding: 1, dx, dy, hard: true }, 2, ({ boat }) => expect(sail(boat.x, boat.y)).toBe(true));
  });
});

describe("the dragon", () => {
  const call = { order: Order.call, x: 9000, y: 8000, extra: 0 };
  it("comes when called, lands softly on the spot and waits", async () => {
    const r = await start();
    let last = r.once(call).dragon, drop = 0, jump = 0;
    expect(last.state).toBe(Dragon.coming);
    const near = r.run({}, 7, ({ dragon }) => {
      if (dragon.height < 25 && last.height > dragon.height) drop = Math.max(drop, (last.height - dragon.height) * 60);
      jump = Math.max(jump, Math.hypot(dragon.x - last.x, dragon.y - last.y));
      last = dragon;
    }).dragon;
    expect(near).toMatchObject({ state: Dragon.waiting, height: 0, pose: 4 });
    expect(Math.hypot(near.x - 9000, near.y - 8000)).toBeLessThan(14);
    expect(drop).toBeLessThan(330);
    expect(jump).toBeLessThan(24);
    expect(r.run({}, 5).dragon).toMatchObject({ state: Dragon.waiting, x: near.x, y: near.y });
  });
  it("springs up and hovers over the same place while nobody steers", async () => {
    const r = await start();
    r.once(call); r.run({}, 7);
    r.once({ riding: 2, order: Order.takeOff });
    const up = r.run({ riding: 2 }, 6).dragon;
    expect(up.state).toBe(Dragon.flying);
    expect(up.height).toBeGreaterThan(300);
    expect(Math.hypot(up.x - 9000, up.y - 8000)).toBeLessThan(20);
  });
  it.each(ways)("flies where it is steered (%s, %s), stops, and lands where it is told", async (dx, dy) => {
    const r = await start();
    r.once(call); r.run({}, 7);
    r.once({ riding: 2, order: Order.takeOff });
    const there = r.run({ riding: 2, dx, dy }, 5).dragon;
    expect(((there.x - 9000) * dx + (there.y - 8000) * dy) / Math.hypot(dx, dy)).toBeGreaterThan(1500);
    expect(off(there.heading, Math.atan2(dy, dx))).toBeLessThan(.06);
    const hover = r.run({ riding: 2 }, 5).dragon;
    expect(hover.speed).toBeLessThan(2);
    const goal = { x: hover.x - 210, y: hover.y + 160 };
    r.once({ riding: 2, order: Order.land, ...goal, extra: 0 });
    const down = r.run({ riding: 2, dx, dy }, 7).dragon;
    expect(down.state).toBe(Dragon.waiting);
    expect(Math.hypot(down.x - goal.x, down.y - goal.y)).toBeLessThan(14);
  });
  it("holds its height over water, and has no travel of its own under reduced motion", async () => {
    const r = await start();
    r.once({ ...call, extra: 60 });
    expect(r.run({}, 8).dragon.height).toBeGreaterThan(50);
    const calm = await start();
    expect(calm.once({ ...call, still: true }, 1 / 60).dragon).toMatchObject({ state: Dragon.waiting, x: 9000, y: 8000, height: 0 });
    calm.once({ riding: 2, still: true, order: Order.takeOff }, 1 / 60);
    const held = calm.run({ riding: 2, still: true }, 2).dragon;
    expect(held).toMatchObject({ state: Dragon.flying, x: 9000, y: 8000 });
  });
});

it("turns a heading into one of five paintings", () => {
  expect(facing(0)).toEqual({ row: 0, flip: 1 });
  expect(facing(Math.PI)).toEqual({ row: 0, flip: -1 });
  expect(facing(Math.PI / 2)).toMatchObject({ row: 2 });
  expect(facing(-Math.PI / 2)).toMatchObject({ row: 4 });
  expect(facing(-Math.PI * 3 / 4)).toEqual({ row: 3, flip: -1 });
  expect(facing(Math.PI * .14, facing(0))).toEqual(facing(0));
  expect(facing(Math.PI * .2, facing(0))).toEqual({ row: 1, flip: 1 });
});
