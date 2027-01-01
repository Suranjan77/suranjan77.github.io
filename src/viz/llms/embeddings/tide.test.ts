import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { compareRows, lookup, project } from "./experiment";
import { aligned, input, sights } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/embeddings.wasm"));
const machine = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [true, false]) for (const scale of [1, 2]) for (const angle of [0, 37, 90]) {
  it(`turns the full link at ${angle}°, scale ${scale}, phone ${phone}`, () => {
    const rows = lookup(scale), u = phone ? 65 : 156;
    const marks = marksOf(machine().frame([...input(phone, 0, 1, scale, angle, angle, false, -1), ...view], 0));
    rows.forEach((row, i) => {
      const [up, across, back] = project(row, angle);
      expect((marks[i].x-marks[5].x)/u).toBeCloseTo(across, 5);
      expect((marks[5].y-marks[i].y)/u).toBeCloseTo(up, 5);
      expect(marks[i].v).toBeCloseTo(back, 5);
    });
    const pair = compareRows(rows[0], rows[1], angle);
    expect(marks[7].v).toBeCloseTo(pair.distance, 5);
    expect(marks[8].v).toBeCloseTo(pair.screen, 5);
  });
}

it("requires a turn and offers a reachable sight on every replay", () => {
  for (let replay = 0; replay < 6; replay++) for (const goal of sights(replay)) {
    const hit = (a: number) => aligned(goal.row, goal.other, 1, a, goal);
    expect(hit(goal.angle)).toBe(false);
    expect(Array.from({length:91}, (_, i) => i).some(hit)).toBe(true);
  }
});
