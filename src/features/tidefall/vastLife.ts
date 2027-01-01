import { cast, shoreCells, type Cell } from "@/viz/kit/paint/atlas";
import type { Walker } from "./folk";
import type { Exports } from "@/viz/kit/scene/run";

export type Mark = { cell: Cell; x: number; y: number; w: number; h: number; angle: number; depth: number };
type Size = { w: number; h: number; foot?: number };
type Ground = (x: number, y: number) => number;
type Solid = (x: number, y: number, radius: number) => boolean;
type LifeExports = Exports & {
  blocked(world: number, cells: number, x: number, y: number, w: number, h: number, foot: number): number;
};
type LifeFrame = {
  (x: number, y: number, dx: number, dy: number, flying: boolean, still: boolean, dt: number,
    ground: Ground, solid: Solid, player?: Size): { marks: Mark[]; folk: Walker[] };
  blocked(x: number, y: number, player?: Size): boolean;
};

const playerSize: Size = { w: 86, h: 82, foot: 36 };
const stride = 16;
const cells = 48 + 9 * 8 * stride;
const inputs = 9;
const output = 528;

/**
 * Each call runs an independent Blood world of people and animals around the
 * walker. They keep clear of a walker on the ground and ignore one in the air.
 */
export async function life(signal: AbortSignal): Promise<LifeFrame> {
  const response = await fetch("/tidefall/vast/life.wasm", { signal });
  if (!response.ok) throw new Error("The valley wildlife could not be loaded");

  let ground: Ground = () => 5;
  let solid: Solid = () => true;
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {
    env: {
      ground: (x: number, y: number) => ground(x, y),
      solid: (x: number, y: number, radius: number) => Number(solid(x, y, radius)),
    },
  });
  const wasm = instance.exports as unknown as LifeExports;
  wasm.__wasm_call_ctors?.();
  const world = wasm.blood_alloc(cells * 8, 16);
  const input = wasm.blood_alloc(inputs * 8, 16);
  const ink = wasm.blood_alloc(output * 4, 16);
  if (!world || !input || !ink) throw new Error("The valley wildlife is out of memory");
  const values = new Float64Array(wasm.memory.buffer, input, inputs);
  const records = new Float32Array(wasm.memory.buffer, ink, output);
  new Float64Array(wasm.memory.buffer, world, cells).fill(0);

  function frame(x: number, y: number, dx: number, dy: number, flying: boolean, still: boolean, dt: number,
    nextGround: Ground, nextSolid: Solid, player = playerSize) {
    ground = nextGround;
    solid = nextSolid;
    values.set([x, y, dx, dy, Number(flying), Number(still), player.w, player.h, player.foot ?? player.h / 2]);
    const count = wasm.frame(input, inputs, world, cells, ink, output, dt);
    const marks: Mark[] = [];
    for (let i = 3; i < count; i += 7) {
      const id = records[i];
      marks.push({
        cell: id < 31 ? cast[id] : shoreCells[id],
        x: records[i + 1], y: records[i + 2], w: records[i + 3], h: records[i + 4],
        angle: records[i + 5], depth: records[i + 6],
      });
    }
    // The people of the roads. Their bodies live in the Blood world, 16 numbers each.
    const all = new Float64Array(wasm.memory.buffer, world, cells), folk: Walker[] = [];
    for (let i = 48; i < cells; i += stride) if (all[i] === 1)
      folk.push({ x: all[i + 1], y: all[i + 2], dx: all[i + 14], dy: all[i + 15], gone: all[i + 5], seed: all[i + 11], moving: all[i + 12] === 1 });
    return { marks, folk };
  }

  // Nobody stops a walker. This tells whether a place is free to land or to step ashore.
  return Object.assign(frame, {
    blocked(x: number, y: number, player = playerSize) {
      return wasm.blocked(world, cells, x, y, player.w, player.h, player.foot ?? player.h / 2) !== 0;
    },
  });
}
