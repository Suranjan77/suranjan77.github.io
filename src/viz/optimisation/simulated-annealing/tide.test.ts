import { apparatus, challenge, jump, lift } from "./tide";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/simulated-annealing.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

const initial = { mode:0, profile:0, temp:2, saved:2, seed:6, index:1, commit:0 };
it("compares spring travel to the actual rise and lands according to the strict decision", () => {
  for (const phone of [false,true]) for (const profile of [0,1]) for (const temp of [0,1.091,1.092,2,2.182,2.183,2.3,5]) {
    const {values,single} = apparatus({...initial,temp,profile,saved:temp,commit:1});
    const [,zero,top,rim,ball] = marksOf(world().frame([...values(phone,false,0,0),...view],0));
    expect(top.v).toBeCloseTo(lift(temp),5);
    expect((zero.y-top.y)/zero.v).toBeCloseTo(lift(temp),5);
    expect((zero.y-rim.y)/zero.v).toBe(single.delta);
    expect(ball.x).toBe(single.accepted ? rim.x : top.x);
    expect(ball.y).toBe(single.accepted ? rim.y : zero.y);
  }
});

it("keeps the two paths and their best pins separate", () => {
  for (const index of [1,8,15,30]) for (const seed of [0,6,99]) {
    const {a,b,values} = apparatus({...initial,mode:1,index,temp:3,seed});
    const m = marksOf(world().frame([...values(true,false,0,0),...view],0));
    expect(m.slice(9,13).map(p => p.v)).toEqual([a.next,a.best,b.next,b.best]);
  }
});

it("every replay needs a release and has a winning dial setting", () => {
  for (let r=0;r<4;r++) for (const i of [0,1,2]) {
    const { start, won } = challenge(i,r);
    expect(won(start.temp,false)).toBe(false);
    const settings = Array.from({length:51},(_,k) => k/10);
    expect(settings.some(t => won(t,true))).toBe(true);
    expect(settings.some(t => !won(t,true))).toBe(true);
    if (i===2) expect(settings.some(t => jump(start.profile,t).accepted && !won(t,true))).toBe(true);
  }
});
