import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { orders, slots, sun, swap, waste } from "./tide";
import { mixedWarps } from "./model";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/pixel-threads.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("each head skips, prints or masks exactly the requested tiles", () => {
  for (const mask of [0,255,101,15,194,0x67]) for (const narrow of [0,1]) for (const call of [0,1]) {
    const m = marksOf(world().frame([narrow,mask,0,call,0,0,...view],0));
    expect(m[5].v+m[12].v).toBe(4*mixedWarps(slots.filter(i=>sun(mask,i)),4));
    for (const g of [0,1]) {
      const hits = slots.slice(g*4,g*4+4).map(i=>Number(sun(mask,i)!==!!call));
      const n = hits.reduce((a,b)=>a+b);
      expect(m[7*g+4].v).toBe(n);
      expect(m.slice(g*7,g*7+4).map(p=>p.v)).toEqual(n ? hits : [-1,-1,-1,-1]);
    }
  }
});
it("every order needs a swap and can be printed with the original tiles", () => {
  for (let r=0;r<12;r++) for (const {mask,limit} of orders(r)) {
    expect(waste(mask)).toBeGreaterThan(limit);
    let arranged = mask;
    for (const i of slots) for (const j of slots) if (j>i && !sun(arranged,i) && sun(arranged,j)) arranged=swap(arranged,i,j);
    expect(waste(arranged)).toBe(limit);
  }
});
