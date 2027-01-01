import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { advanceGrowth, freshGrowth, nextMove, runAssignment } from "./array-blocks";
import { series } from "./arrays";
import { postInput, postRun, type PostState } from "./tide-arrays";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/arrays.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const args = (phone:boolean,state:PostState,win=false) => [...postInput(phone,state,win),0,0,1000,500];

test("each round needs a move and every replay can be won", () => {
  for(let i=0;i<24;i++) {
    const job = postRun(i);
    expect(job.found(0)).toBe(false);
    expect(series.map((_,i)=>i).filter(job.found)).toEqual([job.minute-1]);
    let g = job.start;
    expect(job.moved(g)).toBe(false);
    while(nextMove(g).kind==="copy") g=advanceGrowth(g);
    expect(job.moved(g)).toBe(false);
    expect(job.moved(advanceGrowth(g))).toBe(true);
    expect(job.paid(false,job.cost)).toBe(false);
    expect(job.paid(true,1)).toBe(false);
    expect(Array.from({length:9},(_,n)=>n).filter(n=>job.paid(true,n))).toEqual([[6,2,4][i%3]]);
  }
});

test("the squirrel fetches the requested minute and the cords lead to the edited list", () => {
  for(const phone of [false,true]) {
    for(const selected of [0,3,1,2]) {
      const m=marksOf(scene().frame(args(phone,{mode:0,selected}),0));
      expect(m[2*selected].v).toBe(series[selected]);
      expect(m[32].x).toBe(m[2*selected].x);
      expect([m[33].v,m[34].v]).toEqual([selected+1,selected]);
    }
    for(const copy of [false,true]) {
      const m=marksOf(scene().frame(args(phone,{mode:2,copy,edited:true}),0));
      const {a,b}=runAssignment(copy ? "copy":"alias");
      expect([m[0].v,m[2].v]).toEqual(a);
      expect(m[34].v).toBe(+copy);
      expect(m[+copy*16].v).toBe(b[0]);
    }
  }
});

test("both rows, physical slot pitch and tally agree at every transfer, including a batch", () => {
  for(const phone of [false,true]) {
    let g=freshGrowth();
    const model=scene();
    model.frame(args(phone,{mode:1,growth:g}),0);
    for(;;) {
      const m=marksOf(scene().frame(args(phone,{mode:1,growth:g}),0));
      expect([m[33].v,m[34].v,m[35].v,m[36].v]).toEqual([g.size,g.copies,g.capacity,g.copied===null ? 0 : g.capacity*2]);
      for(let j=0;j<16;j++) {
        const i=j%8,cap=m[j<8 ? 35 : 36].v;
        expect(m[2*j].v).toBe(i>=cap ? -1 : i<(j<8 ? g.size : g.copied ?? 0) ? 101+i : 0);
        if(i>0 && i<cap) expect(m[2*j+1].x-m[2*j-1].x).toBe(phone ? 44 : 113);
      }
      if(nextMove(g).kind==="done") break;
      g=advanceGrowth(g);
    }
    const end=args(phone,{mode:1,growth:g},true);
    for(let i=0;i<240;i++) model.frame(end,1/60);
    const ink=model.frame(end,1/60);
    expect(ink[3]).toBe(0);
    expect(marksOf(ink)[37].v).toBe(1);
    expect(marksOf(ink)[34].v).toBe(6);
  }
});
