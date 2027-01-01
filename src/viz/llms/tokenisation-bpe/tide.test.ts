import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { train } from "./experiment";
import { input, jobs } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/tokenisation-bpe.wasm"));
const machine = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [false, true]) for (const [text, passes, inspect] of [
  ["low low lower", 0, 0], ["aaaa", 0, 0], ["aaaa", 1, 0], ["😀 a😀 a", 1, 1], ["a".repeat(36), 35, 0], ["", 0, 0],
] as const) it(`places ${text} after ${passes} strokes, phone ${phone}`, () => {
  const marks = marksOf(machine().frame([...input(phone, text, passes, inspect, false), ...view], 0));
  const { tokens, options } = train(text, passes), pair = options[inspect] ?? options[0];
  const ids = tokens.flatMap((token, i) => Array.from(token, () => i+1));
  expect(marks).toHaveLength(2*ids.length);
  ids.forEach((id, i) => {
    expect(marks[i*2].v).toBe(id);
    const seam = !options.some(o => o.seams.includes(i+1)) ? 0 : !pair.seams.includes(i+1) ? 1 : pair.consumed.includes(i+1) ? 2 : 3;
    expect(marks[i*2+1].v).toBe(seam);
  });
});

it("starts unsolved and each replay has a possible stroke and a real collision", () => {
  for (let replay = 0; replay < 9; replay++) {
    jobs(replay).forEach(({ corpus, target }, i) => {
      expect(Array.from(corpus)).not.toHaveLength(target);
      const { tokens, rules } = train(corpus, 1);
      expect(tokens).toHaveLength(target);
      if (i === 1) expect(rules[0].seams.length).toBeGreaterThan(rules[0].consumed.length);
      if (i === 2) expect(rules[0].consumed.length).toBeLessThanOrEqual(5);
    });
  }
});
