/** Runs a lesson that was written in Blood. */
/** A place that Blood gave the page, in the units of the picture, and the number that goes with it. */
export type Mark = { x: number; y: number; v: number };
export type Exports = {
  memory: WebAssembly.Memory; __wasm_call_ctors?: () => void;
  blood_alloc(bytes: number, align: number): number; blood_free(at: number, bytes: number): void;
  frame(input: number, inputs: number, world: number, cells: number, ink: number, numbers: number, dt: number): number;
};

/** One running lesson. It keeps its world between frames, and starts afresh with `reset`. */
export function run(exports: Exports, cells = 1024) {
  exports.__wasm_call_ctors?.();
  const lend = (bytes: number) => { const at = exports.blood_alloc(bytes, 16) >>> 0; if (!at) throw new Error("The scene is out of memory"); return at; };
  let room = 1 << 16, inputs = 0, input = 0, ink = lend(room * 4);
  const world = lend(cells * 8), reset = () => new Float64Array(exports.memory.buffer, world, cells).fill(0);
  reset();
  return {
    reset,
    /** Moves the world on by `dt` seconds. The numbers are only good until the next call. */
    frame(values: readonly number[], dt: number): Float32Array {
      if (values.length > inputs) { input = lend(values.length * 8); inputs = values.length; }
      new Float64Array(exports.memory.buffer, input, values.length).set(values);
      let need = exports.frame(input, values.length, world, cells, ink, room, dt) >>> 0;
      if (need > room) {
        exports.blood_free(ink, room * 4); room = Math.ceil(need * 1.5); ink = lend(room * 4);
        need = exports.frame(input, values.length, world, cells, ink, room, 0) >>> 0;
      }
      return new Float32Array(exports.memory.buffer, ink, need);
    },
  };
}
export function marksOf(ink: Float32Array): Mark[] {
  const from = ink.length - ink[2] * 3;
  return Array.from({ length: ink[2] }, (_, i) => ({ x: ink[from + i * 3], y: ink[from + i * 3 + 1], v: ink[from + i * 3 + 2] }));
}
