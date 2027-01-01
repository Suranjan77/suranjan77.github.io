import { readFileSync,statSync } from "node:fs";
import { expect,test } from "vitest";
import { run,type Exports } from "../scene/run";
import { cast,shoreCells } from "./atlas";
import { depth,tiles } from "@/features/tidefall/shore";

const path="public/tidefall/slice/";
function start(){
  const binary=new WebAssembly.Module(readFileSync(path+"paint.wasm"));
  return run(new WebAssembly.Instance(binary).exports as unknown as Exports,42000);
}
test("one lake plate on arrival and the four touching pieces at a corner",()=>{
  expect(tiles(2931,1805,1920,1080)).toEqual([4]);
  expect(tiles(1954,1203,580,980)).toEqual([0,1,3,4]);
  const bytes=(...names:string[])=>names.reduce((total,n)=>total+statSync(path+n+".webp").size,statSync(path+"paint.wasm").size);
  for(const title of ["valley","portrait"])expect(bytes(title,"life","flight","wake")).toBeLessThan(1500000);
  expect(bytes("lake4","skiff","life","farm","orchard","thopa","work","wake")).toBeLessThan(3000000);
});
test("every painted cell lies inside its sheet",()=>{
  for(const [,x,y,w,h] of shoreCells){
    expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);
    expect(x+w).toBeLessThanOrEqual(1);expect(y+h).toBeLessThanOrEqual(1);
  }
});
// The title ink: time, count, 160 by 70 water heights, then the sprites.
type Sprite={id:number;x:number;y:number;w:number;h:number;a:number;alpha:number;fx:number};
function title(portrait=0){
  const sim=start();
  let first=true;
  return (dt:number,still=0)=>{
    const input=[portrait,still,...(first?Array(11200).fill(1):[])];
    first=false;
    const ink=sim.frame(input,dt);
    const sprites:Sprite[]=[];
    for(let i=11202;i<ink.length;i+=8){
      const [id,x,y,w,h,a,alpha,fx]=ink.slice(i,i+8);
      sprites.push({id,x,y,w,h,a,alpha,fx});
    }
    return {sprites,height:ink.slice(2,11202)};
  };
}
const walks=(s:Sprite)=>s.id>=17&&s.id<23&&s.fx===0;
const deer=(s:Sprite)=>s.id>=5&&s.id<=10&&s.fx===16;
const wings=(s:Sprite)=>s.id>=23&&s.id<31&&s.fx===0;

test.each([0,1])("still mode holds the title picture %i, and every number in it is finite",portrait=>{
  const still=title(portrait);
  const a=still(0,1).sprites;
  expect(a.every(s=>Object.values(s).every(Number.isFinite))).toBe(true);
  expect(a.some(wings)).toBe(true);
  const b=still(.08,1).sprites;
  expect(b.filter(s=>s.fx!==20)).toEqual(a.filter(s=>s.fx!==20));
});
test.each([0,1])("for two minutes no animal stands on another in picture %i",portrait=>{
  const frame=title(portrait);
  let worst=0;
  for(let i=0;i<3600;i++){
    const herd=frame(1/30).sprites.filter(deer);
    expect(herd).toHaveLength(5);
    for(const a of herd)for(const b of herd)if(a!==b){
      // Share of the smaller body that lies over the other one.
      const w=Math.min(Math.abs(a.w),Math.abs(b.w)),h=Math.min(a.h,b.h);
      const over=Math.max(0,(Math.abs(a.w)+Math.abs(b.w))/2-Math.abs(a.x-b.x))*Math.max(0,(a.h+b.h)/2-Math.abs(a.y-b.y));
      worst=Math.max(worst,Math.min(1,over/(w*h)));
    }
  }
  expect(worst).toBeLessThan(.36);
});
test("walkers keep their feet on the deck of the bridge and do not pass through each other",()=>{
  const frame=title();
  let crossings=0;
  for(let i=0;i<3600;i++){
    const people=frame(1/30).sprites.filter(walks);
    for(const s of people)if(s.x>1030&&s.x<1126){
      crossings++;
      // The crown of the painted deck lies between its far and near walls.
      const middle=[571.5,564.5,560.5,563],at=[1030,1060,1095,1126],k=at.findIndex(x=>x>s.x);
      const y=middle[k-1]+(middle[k]-middle[k-1])*(s.x-at[k-1])/(at[k]-at[k-1]);
      expect(Math.abs(s.y+.48*s.h-y)).toBeLessThan(2.5);
    }
    // Two people going the same way never share a pace of the bridge.
    const bridge=people.filter(s=>s.x>1030&&s.x<1126);
    for(const a of bridge)for(const b of bridge)if(a!==b&&Math.sign(a.w)===Math.sign(b.w))
      expect(Math.abs(a.x-b.x)).toBeGreaterThan(16);
  }
  expect(crossings).toBeGreaterThan(500);
});
test("the dragon stays up by beating, sinks while gliding and never jumps",()=>{
  const frame=title();
  let last:Sprite|undefined,seen=0,away=0;
  const poses=new Set<number>(),sides=new Set<number>();
  for(let i=0;i<7200;i++){
    const dragon=frame(1/60).sprites.find(wings);
    if(!dragon){last=undefined;away++;continue;}
    seen++;poses.add(dragon.id);sides.add(Math.sign(dragon.w));
    expect(dragon.y).toBeGreaterThan(40);expect(dragon.y).toBeLessThan(620);
    if(last)expect(Math.abs(dragon.x-last.x)).toBeLessThan(6);
    last=dragon;
  }
  expect(poses.size).toBe(8);
  expect(sides.size).toBe(2);
  expect(seen).toBeGreaterThan(away*.5);
});
test("water runs downhill over the falls and its landing sends waves over the lake",()=>{
  const frame=title();
  frame(1/60);
  const drops=(l:Sprite[])=>l.filter(s=>s.fx===20&&s.h>s.w*1.5);
  const before=drops(frame(1/60).sprites),after=drops(frame(1/60).sprites);
  expect(before.length).toBeGreaterThan(60);
  // Each drop is found again a little lower down.
  const fell=before.filter(a=>after.some(b=>b.y>a.y&&b.y-a.y<8&&Math.abs(b.x-a.x)<2)).length;
  expect(fell/before.length).toBeGreaterThan(.85);
  let peak=0,far=0;
  for(let i=0;i<1800;i++){
    const h=frame(1/60).height;
    for(const v of h)peak=Math.max(peak,Math.abs(v));
    far=Math.max(far,Math.abs(h[110+20*160]));
  }
  expect(peak).toBeLessThan(40);
  expect(far).toBeGreaterThan(.02);
});
test("from the raft to the pier, sail, land, return and check the deep limit",()=>{
  const sim=start();
  const step=(dx=0,dy=0,serial=0,action=0)=>sim.frame([2,1,1920,1017,dx,dy,1,serial,action,0,0],.05);
  const first=step().slice();
  expect(first).toEqual(step());
  expect(first[5]).toBe(4);
  for(let i=11;i<first.length;i+=8){
    expect(shoreCells[first[i]]).toBeDefined();
    expect(Number.isFinite(depth(first,i))).toBe(true);
  }
  for(let i=0;i<22;i++)step(0,1);
  expect(step()[5]).toBe(1);
  const aboard=step(0,0,1,6);
  expect(aboard[5]).toBe(3);
  const hull=aboard.findIndex((id,i)=>i>=11&&(i-11)%8===0&&id===1&&aboard[i+7]===0);
  const rider=aboard.findIndex((id,i)=>i>=11&&(i-11)%8===0&&id===41&&aboard[i+7]===11);
  expect(hull).toBeGreaterThan(0);
  expect(rider).toBeGreaterThan(hull);
  expect(depth(aboard,rider)).toBeGreaterThan(depth(aboard,hull));
  for(let i=0;i<20;i++)step(1,0,1);
  expect(step(0,0,1)[5]).toBe(2);
  for(let i=0;i<20;i++)step(-1,0,1);
  expect(step(0,0,2,6)[5]).toBe(1);
  expect(step(0,0,3,7)[5]).toBe(4);
  for(let i=0;i<100;i++)step(1,0,3);
  expect(step(0,0,3)[1]).toBeLessThan(3210);
});
test("the stag flees from a nearby walker and holds its ground in still mode",()=>{
  for(const still of [0,1]){
    const sim=start();
    const step=(visit=0)=>sim.frame([2,still,1920,1017,0,0,0,visit,4,2350,1770],.05);
    const stag=(frame:Float32Array)=>{
      for(let i=11;i<frame.length;i+=8){
        if(frame[i]>=70&&frame[i]<=74&&frame[i+7]===16)return frame[i+1];
      }
      throw Error("Missing stag");
    };
    const home=stag(step());
    expect(home).toBeCloseTo(2288.626,1);
    expect(step(1)[1]).toBe(2350);
    for(let j=0;j<9;j++)step(1);
    const after=stag(step(1));
    if(still)expect(after).toBe(home);
    else expect(after).toBeLessThan(home-80);
  }
});
test("a frame that is stamped before the one it follows does not stop the title",()=>{
  for(const portrait of [0,1]){
    const frame=title(portrait);
    for(let i=0;i<40;i++)frame(1/60);
    const before=frame(0).sprites.filter(wings)[0];
    for(const dt of [-.004,-.5])expect(frame(dt).sprites.filter(wings)[0].x).toBeCloseTo(before.x,3);
    expect(frame(1/60).sprites.length).toBeGreaterThan(20);
  }
});
