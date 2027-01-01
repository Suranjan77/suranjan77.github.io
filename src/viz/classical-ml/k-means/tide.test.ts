import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/k-means.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];
import { choose, error, oneRound, photo, settle, type Colour } from "./model";
import { initial, loom, passes, warp, woven } from "./tide";

const dye = ({r,b}:Colour)=>Math.max(1,Math.round(r)*65536+Math.round((r+b)/2)*256+Math.round(b));
const from = initial.map(([r,b])=>({r,b}));
it("threads, dye and pin counts follow the real assignment at both sizes, ties and extremes",()=>{
  for(const small of [false,true]) for(const c of [from.slice(0,3),[{r:0,b:255}],from,[{r:255,b:0},{r:255,b:0},{r:43.7,b:99.3}]]) {
    const marks=marksOf(scene().frame([...loom([c],small,false,false),...view],0)), chosen=choose(photo,c);
    c.forEach((p,j)=>{
      expect(marks[j].x).toBeCloseTo((small?180:500)+(p.r/255-.5)*(small?288:798),3);
      expect(marks[j].y).toBeCloseTo((small?367:336)+(.5-p.b/255)*(small?288:798*.306),3);
      expect(marks[j].v).toBe(chosen.filter(id=>id===j).length);
    });
    chosen.forEach((j,i)=>{
      expect(marks[c.length+2*i].v).toBe(j);
      expect(marks[c.length+2*i+1].v).toBe(dye(c[j]));
    });
  }
});

it("keeps every thread attached during a move and reaches the rounded balance before repainting",()=>{
  for(const a of [from.slice(0,3),warp(1,0),warp(2,1),from]) {
    const world=scene(), end=settle(photo,a), path=passes(end.colours,{colours:a,error:error(photo,a),rounds:end.rounds});
    const data=[...loom(path,false,false,false),...view];
    const old=choose(photo,a), next=oneRound(photo,a);
    const frame=(dt:number)=>marksOf(world.frame(data,dt));
    const mid=frame(.12);
    old.forEach((j,i)=>expect(mid[a.length+2*i].v).toBe(j));
    if(end.rounds) {
      const step=frame((Math.min(3,.78+.23*end.rounds)/end.rounds)*.7-.12);
      next.forEach((p,j)=>expect(step[j].x).toBeCloseTo(500+798*(p.r/255-.5),3));
    }
    for(let i=0;i<110;i++) world.frame(data,.03);
    expect(world.frame(data,.03)[3]).toBe(0);
    const last=frame(0);
    choose(photo,end.colours).forEach((j,i)=>expect(last[a.length+2*i+1].v).toBe(dye(end.colours[j])));
  }
});
it("gives every replay a reachable weave and a real risk on the final try",()=>{
  for(let replay=0;replay<3;replay++) for(let i=0;i<3;i++) {
    const a=warp(i,replay);
    expect(woven(i,a,false)).toBe(false);
    if(i===2) expect(woven(i,settle(photo,a).colours,true)).toBe(false);
    if(i===1) a[3]={r:36,b:35};
    if(i===2) a[0]={r:115,b:146};
    expect(woven(i,i===0?oneRound(photo,a):settle(photo,a).colours,true)).toBe(true);
  }
});
