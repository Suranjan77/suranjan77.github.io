import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { rollout } from "./model";
import { protects, shifts } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/rollouts.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("opens exactly the exposed tills, including at the tie", () => {
  for (const narrow of [0,1]) for (const [first,wait,fault] of [[10,5,12],[10,12,12],[50,20,12],[100,20,12],[10,30,45],[1,0,1],[100,60,60],[37,59,60],[1,60,1]]) {
    const m = marksOf(world().frame([narrow,first,wait,fault,0,0,...view],0));
    const result = rollout(first,wait,fault), tills = m.slice(0,100);
    expect(tills.filter(p=>p.v===2)).toHaveLength(first);
    expect(tills.filter(p=>p.v===1)).toHaveLength(result.later);
    expect(tills.filter(p=>p.v===0)).toHaveLength(result.protected);
    expect(m[105].v).toBe(result.affected);
    expect(m[104].v).toBe(Math.min(wait,fault));
    expect(m[100].x-m[101].x).toBeCloseTo((wait-fault)*m[103].v,3);
  }
});
it("all shifts need a change and the stop at the deadline works", () => {
  for(let i=0;i<6;i++) for(const shift of shifts(i)) {
    expect(protects(shift.start,shift)).toBe(false);
    const {fault} = shift.start;
    expect(protects({first:100-shift.save,wait:fault,fault},shift)).toBe(true);
    expect(protects({first:100-shift.save,wait:fault-1,fault},shift)).toBe(false);
  }
});
