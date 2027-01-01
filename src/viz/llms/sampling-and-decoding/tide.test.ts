import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { contexts, sample, type Settings } from "./experiment";
import { catches, input, orders } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/sampling-and-decoding.wasm"));
const machine = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];
const start = { temperature:1, mode:1, p:1, k:2, draw:.6, seed:17, focus:1 };

for (const phone of [false, true]) for (const patch of [{}, {p:.75}, {temperature:0}, {temperature:.05}, {temperature:3,draw:.999}, {p:.37,temperature:1.85}, {mode:2,k:1}]) {
  it(`measures both ends of the silk, ${JSON.stringify(patch)}, phone ${phone}`, () => {
    const s: Settings = {...start,...patch};
    for (const masses of contexts) {
      const {rows,kept} = sample(masses,s);
      const marks = marksOf(machine().frame([...input(phone,masses,s,s.p,false,false),...view],0));
      const [pin, scissors, edge, rail] = marks.slice(10);
      expect((pin.x-rail.x)/rail.v).toBeCloseTo(s.draw,5);
      expect((scissors.x-rail.x)/rail.v).toBeCloseTo(s.p,5);
      expect((edge.x-rail.x)/rail.v).toBeCloseTo(kept,5);
      rows.forEach((r,i) => {
        const [a,b] = marks.slice(2*i);
        expect(a.v).toBeCloseTo(r.raw,5);
        expect(b.v).toBeCloseTo(r.mass,5);
        expect((a.x-rail.x)/rail.v + a.v/2).toBeCloseTo(r.top,5);
        expect((b.x-rail.x)/rail.v + b.v/2).toBeCloseTo(r.bottom,5);
      });
    }
  });
}

it("moves the thread across a stationary pin and stops", () => {
  const world = machine();
  const frame = (p:number) => world.frame([...input(false,contexts[0],{...start,p},p,false,false),...view],.016);
  const first = marksOf(frame(1));
  let now = frame(.75);
  for(let t=0;t<124 && now[3];t++) now = frame(.75);
  expect(now[3]).toBe(0);
  const last = marksOf(now);
  expect(last[10].x).toBe(first[10].x);
  expect(first[1].v).toBe(.5);
  expect(last[1].v).toBe(.625);
});

it("starts with the wrong word and makes every replay solvable, with the longest possible cloth", () => {
  for(let replay=0; replay<9; replay++) orders(replay).forEach((order,i) => {
    const s = {...start,draw:order.draw};
    expect(catches(s,order)).toBe(false);
    const settings = Array.from({length:i ? 100:60},(_,j) => i ? {...s,p:(j+1)/100} : {...s,temperature:(j+1)/20});
    expect(settings.some(option => catches(option, order))).toBe(true);
    if (i===2) for(const option of settings) {
      const cloth=sample(contexts[0], option);
      if(cloth.selected.index===order.word) expect(cloth.rows.filter(r=>r.allowed).length).toBeLessThanOrEqual(order.threads);
    }
  });
});
