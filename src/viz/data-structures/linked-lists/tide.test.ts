import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { offers, redo, type, undo, type History } from "./model";
import { input, voyage } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/linked-lists.wasm"));
const full = { line: [1, 2, 3, 1, 2], at: 5, dropped: [] };
it("keeps the lamp and every book attached to the editor history", () => {
  for (const phone of [false, true]) {
    const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
    for (const h of [voyage(0, 0).start, full, type(undo(undo(undo(full))), 1), { line: [], at: 0, dropped: [] }]) {
      const frame = () => world.frame([...input(phone, h, false), 0, 0, 1000, 500], .016);
      let ink = frame();
      for (let i = 0; i < 125 && ink[3]; i++) ink = frame();
      expect(ink[3]).toBe(0);
      const m = marksOf(ink);
      expect(m[0].v).toBe(h.at);
      expect(m[0].x).toBeCloseTo(m[1 + h.at].x - (phone ? 45 : 0), 4);
      for (let i = 0; i < 5; i++) {
        expect(m[2 + i].v).toBe(h.line[i] ?? 0);
        expect(m[7 + i].v).toBe(h.dropped[i] ?? 0);
      }
    }
  }
});

it("requires a move and has a reachable answer on each replay", () => {
  for (let replay = 0; replay < 6; replay++) for (let round = 0; round < 3; round++) {
    const { start, won } = voyage(replay, round);
    expect(won(start)).toBe(false);
    let h: History = start;
    for (let i = 0; i <= start.line.length; i++) {
      if (won(h) || offers(h).some(c => won(type(h, c)))) break;
      h = (round === 1 ? redo : undo)(h);
    }
    expect(won(h) || offers(h).some(c => won(type(h, c)))).toBe(true);
  }
});
