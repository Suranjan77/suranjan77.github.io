import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { orders, race, treeOf, type Add } from "./threads";
import { gateInput, liftInput, shift } from "./tide-threads";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/shared-memory.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view=[0,0,1000,500];

function joins(numbers:number[],long=false) {
  const steps:Add[]=[];
  for(let j=1;j<numbers.length;j++){
    const left=treeOf(numbers,steps).left;
    steps.push([left[0],left[long?left.length-1:1]]);
  }
  return steps;
}

test("every replay starts unsolved, a genuine mistake fails and each target is reachable",()=>{
  for(let r=0;r<24;r++){
    const job=shift(r), a=job.first,b=job.other;
    expect(job.safe([a])).toBe(false);
    expect(job.safe([a,b,b,a])).toBe(false);
    expect(job.safe([a,a,b,b])).toBe(true);
    expect(job.stacked([])).toBe(false);
    expect(job.stacked(joins(job.tickets,true))).toBe(false);
    expect(job.stacked(joins(job.tickets))).toBe(true);
    expect(job.reproduced(false,0)).toBe(false);
    expect([0,1,2,3].filter(n=>job.reproduced(true,n))).toEqual([6-job.target]);
  }
});

test("all door schedules match the shared board, both private reads and each visitor",()=>{
  const check=(order:number[],times:number,phone:boolean)=>{
    const result=race(order,times);
    const marks=marksOf(scene().frame([...gateInput(phone,times,order,false),...view],0));
    expect(marks[0].v).toBe(result.board);
    expect(marks[1].v).toBe(result.racers[0].done+result.racers[1].done);
    result.racers.forEach((r,i)=>{
      const start=2+i*(3+times);
      expect(marks[start].v).toBe(r.done);
      expect(marks[start+1].v).toBe(r.hand??-1);
      expect(marks.slice(start+3,start+3+times).filter(p=>p.v===1)).toHaveLength(r.done);
    });
  };
  for(const times of [1,3]){
    orders(2*times).forEach((o,i)=>check(o,times,i%2===1));
    for(const phone of [true,false]) for(let j=0;j<=4*times;j++) check(shift(0).delayed(3).slice(0,j),times,phone);
  }
},20000);

test("lift heights and tickets agree with the dependency tree, including a chain of fifteen",()=>{
  for(const n of [4,8,16]) for(const phone of [false,true]) for(const long of [true,false]){
    const numbers=Array.from({length:n},(_,i)=>1+i%8);
    const all=joins(numbers,long);
    for(let end=0;end<n;end++){
      const adds=all.slice(0,end), tree=treeOf(numbers,adds);
      const m=marksOf(scene().frame([...liftInput(phone,numbers,adds,null,false),...view],0));
      expect(m[0].v).toBe(tree.rounds);
      tree.left.forEach((id,j)=>{
        const [tag,base,index]=m.slice(j*3+1,j*3+4);
        expect([tag.v,base.v,index.v]).toEqual([tree.sums[id].value,tree.sums[id].round,id]);
        expect(tag.y).toBeGreaterThan(50);
        expect(tag.y).toBeLessThan(485);
      });
    }
  }
});

test("a private note really moves, then overwrites a newer total and comes to rest",()=>{
  const model=scene(), job=shift(0);
  const go=(order:number[],won=false)=>model.frame([...gateInput(false,3,order,won),...view],1/60);
  const x=marksOf(go([]))[0].x;
  const start=marksOf(go([0]))[3];
  expect(start.x).toBeLessThan(x);
  for(let i=0;i<40;i++)go([0]);
  expect(marksOf(go([0]))[3].x).toBeLessThan(start.x);
  const order=job.delayed(2);
  const seen=new Set<number>();
  for(let i=0;i<240;i++)seen.add(marksOf(go(order,true))[0].v);
  expect([...seen]).toEqual([0,1,2,3,4]);
  const ink=go(order,true);
  expect(ink[3]).toBe(0);
  expect(marksOf(ink).at(-1)?.v).toBe(1);
});
