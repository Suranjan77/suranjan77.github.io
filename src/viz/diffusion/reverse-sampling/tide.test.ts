import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { fork } from "./forks";
import { cleanFleet, fleet, moored, voyage } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/reverse-sampling.wasm"));
for (const small of [0,1]) it(`carries each signed drift from its own gate, narrow ${small}`, () => {
  const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
  for (const [t,xt,c,n,hold] of [[5,0,7,4,0],[5,0,7,5,0],[8,-8,999,0,0],[1,8,0,999,0],[3,-.377,62,8,1],[3,-.377,62,8,0]]) {
    const p = fleet(t,xt,c,n);
    const values = [small,t,xt,p.common,p.c0,p.mean,0,hold,p.common+.4,0,t===1?2:1,c,n,...p.draws,0,0,1000,500];
    let ink = world.frame(values,.016);
    for(let i=0;i<125 && ink[3];i++) ink=world.frame(values,.016);
    expect(ink[3]).toBe(0);
    const [left,right,rule,mean,dock,...boats] = marksOf(ink);
    expect((dock.x-rule.x)/rule.v).toBeCloseTo(.4,5);
    expect(dock.v/rule.v).toBeCloseTo(t===1?0:.1,6);
    expect(boats).toHaveLength(16);
    expect((mean.x-rule.x)/rule.v+p.common).toBeCloseTo(p.mean,5);
    boats.forEach((b,i)=>{
      expect(Math.abs(b.x-rule.x)).toBeLessThan(small?133:390);
      for (const other of boats.slice(0,i)) expect(Math.hypot(other.x-b.x,other.y-b.y)).toBeGreaterThan(16);
      const f = fork(t,xt,i,c,n), gate = f.component ? right : left;
      expect(gate.v).toBeCloseTo(f.centre,5);
      expect((b.x-gate.x)/rule.v).toBeCloseTo(hold ? 0 : f.displacement,5);
      expect(b.v).toBeCloseTo(hold ? f.centre : f.value,5);
    });
  }
});

it("starts outside each dock and allows all three catches on every replay", () => {
  const {boats} = fleet(5,0,7,4);
  for (let r=0;r<4;r++) {
    const {first,boat,last,crossing} = voyage(r);
    for (const goal of [first,crossing]) {
      expect(moored(boats[0].value,goal)).toBe(false);
      expect(boats.some(b=>moored(b.value,goal))).toBe(true);
    }
    for (const noise of [0,4,17,999]) {
      expect(cleanFleet(fleet(4,0,7,noise),boat,last)).toBe(false);
      expect(cleanFleet(fleet(1,0,7,noise),boat,last)).toBe(true);
    }
  }
});
