import { it, expect } from "vitest";
import { readExperiment } from "@/viz/kit/experimentState";
import { fitLine } from "./model";
import { mail, opening, picture, spec, success } from "./tide";
import { readFileSync } from "node:fs";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/regression.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

const base = readExperiment(spec, [], new URLSearchParams());
it("puts seals on their probabilities, blocking equality and keeping scores independent of the gate", () => {
  for (const phone of [true, false]) for (const patch of [{}, { data: 2, slope: 4, intercept: 5 }, { data: 1, slope: -4, intercept: -5 }, { slope: 0 }, { intercept: -4 }, { slope: .347, intercept: -1.273 }]) {
    const w = world();
    for (const gate of [.6, .01, .5, .99]) {
      const s = { ...base, ...patch, gate }, { results } = mail(s);
      const [handle, , ...marks] = marksOf(w.frame([...picture(s, phone, false, false), ...view], .016));
      expect(handle.y).toBeCloseTo(356 - 256 * gate, 3);
      results.forEach((r, i) => {
        expect(marks[i * 2].v).toBeCloseTo(r.p, 6);
        expect(marks[i * 2].y).toBeCloseTo(356 - 256 * r.p, 3);
        expect(marks[i * 2 + 1].v).toBe(r.decision);
      });
    }
  }
});

it("the released springs find the least-squares rail for all four racks", () => {
  for (const data of [0, 1, 2, 3]) {
    const w = world(), s = { ...base, mode: 0, data, slope: -4, intercept: 5 };
    const { rows } = mail(s), fit = { ...s, ...fitLine(rows), fit: 1 };
    w.frame([...picture(s, false, false, false), ...view], .016);
    const values = [...picture(fit, false, false, false), ...view];
    for (let i = 0; i < 100; i++) w.frame(values, .016);
    const ink = w.frame(values, .016), [, origin, ...marks] = marksOf(ink);
    expect(ink[3]).toBe(0);
    mail(fit).results.forEach(({ z }, i) => expect((origin.y - marks[i * 2].y) / origin.v).toBeCloseTo(z, 4));
  }
});

it("requires play on each replay, including a decision that can fail", () => {
  for (const replay of [0, 1]) {
    const a = opening(0, replay), b = opening(1, replay), c = opening(2, replay);
    [a,b,c].forEach((s,i) => expect(success(i, s, false)).toBe(false));
    expect(success(0, { ...a, gate: .5 }, false)).toBe(true);
    expect(success(1, { ...b, gate: .99 }, false)).toBe(false);
    expect(success(1, { ...b, intercept: -3.5 }, false)).toBe(true);
    expect(success(2, c, true)).toBe(false);
    expect(success(2, { ...c, gate: replay ? .7 : .5 }, true)).toBe(true);
  }
});
