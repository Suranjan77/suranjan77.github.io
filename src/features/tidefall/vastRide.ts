import type { Exports } from "@/viz/kit/scene/run";

/** What the dragon is doing. The numbers are those of ride.blood. */
export const Dragon = { away: 0, coming: 1, waiting: 2, spring: 3, flying: 4, landing: 5, leaving: 6 } as const;
export const Order = { none: 0, launch: 1, call: 2, takeOff: 3, land: 4, leave: 5, reset: 6 } as const;
export type Ride = {
  boat: { x: number; y: number; heading: number; speed: number; stroke: number };
  dragon: { state: number; x: number; y: number; heading: number; height: number; bank: number; speed: number; pose: number; since: number };
};
export type Move = {
  riding: 0 | 1 | 2; dx: number; dy: number; hard: boolean; still: boolean;
  order?: number; x?: number; y?: number; extra?: number;
};

/** The skiff and the dragon, run by Blood. Nothing held means neither of them goes anywhere. */
export async function rides(signal: AbortSignal, sail: (x: number, y: number) => boolean) {
  const response = await fetch("/tidefall/vast/ride.wasm", { signal });
  if (!response.ok) throw new Error("The boat and the dragon could not be loaded");
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {
    env: { sail: (x: number, y: number) => Number(sail(x, y)) },
  });
  const wasm = instance.exports as unknown as Exports;
  wasm.__wasm_call_ctors?.();
  const world = wasm.blood_alloc(32 * 8, 16), input = wasm.blood_alloc(9 * 8, 16), ink = wasm.blood_alloc(14 * 4, 16);
  if (!world || !input || !ink) throw new Error("The boat and the dragon are out of memory");
  new Float64Array(wasm.memory.buffer, world, 32).fill(0);
  return (move: Move, dt: number): Ride => {
    new Float64Array(wasm.memory.buffer, input, 9).set([move.riding, move.dx, move.dy, Number(move.hard), Number(move.still),
      move.order ?? 0, move.x ?? 0, move.y ?? 0, move.extra ?? 0]);
    wasm.frame(input, 9, world, 32, ink, 14, dt);
    const [bx, by, heading, speed, stroke, state, x, y, dh, height, bank, ds, pose, since] = new Float32Array(wasm.memory.buffer, ink, 14);
    return { boat: { x: bx, y: by, heading, speed, stroke }, dragon: { state, x, y, heading: dh, height, bank, speed: ds, pose, since } };
  };
}

/** A painted heading, 0 to the right, 1 down and right, 2 down, 3 up and right, 4 up, mirrored for the left half. */
export function facing(heading: number, before?: { row: number; flip: 1 | -1 }) {
  const eighth = Math.PI / 4, at = (k: number) => ({ row: [0, 1, 2, 1, 0, 3, 4, 3][k], flip: (k > 2 && k < 6 ? -1 : 1) as 1 | -1 });
  const exact = ((heading / eighth) % 8 + 8) % 8;
  if (before) {
    // Hold a picture a little past its edge, so that a course between two of them doesn't flicker.
    for (let k = 0; k < 8; k++) {
      const face = at(k), off = Math.abs((exact - k + 12) % 8 - 4);
      if (face.row === before.row && (face.flip === before.flip || face.row === 2 || face.row === 4) && off < .62) return before;
    }
  }
  return at(Math.round(exact) % 8);
}
