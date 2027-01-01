import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/k-nearest-neighbours.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports, 22600);
const view = [0, 0, 1000, 500];
import { neighbourFixture, scaledNeighbours } from "./model";
import { lands, trials, voyage, zones } from "./tide";

it("only selected boats raise sails even with a distance tie and a second boat on the buoy", () => {
  for (const narrow of [0,1]) for (const [x,y,k,s] of [[0,0,3,1], [.06,0,3,1], [-2.6,2.6,1,.35], [2.6,-2.6,13,2], [.11,-.57,7,1.35],[0,-.5,1,1]]) {
    const points = [...neighbourFixture,{x:2.62,y:2.62,c:1}], v = scaledNeighbours(points,x,y,k,s);
    const input = [narrow,x,y,s,k,0,1,points.length,1,0,v.radius,...points.flatMap((p,i)=>[p.x,p.y,p.c,v.ordered.indexOf(i)]),...zones(points,k,s),...view];
    const world = scene(), [centre,...boats] = marksOf(world.frame(input,0)).slice(0,1+points.length);
    expect(centre.v).toBeCloseTo(v.radius,5);
    boats.forEach((p,i)=>{
      expect(p.v).toBe(v.neighbours.indexOf(i)+1);
      expect(Math.hypot((p.x-centre.x)*s/(narrow?53:138),(p.y-centre.y)/(narrow?68:75))).toBeCloseTo(v.distances[i],4);
    });
    input[9]++;
    const wave = world.frame(input,.016);
    expect(wave[3]).toBe(1);
    for(let i=0;i<120;i++) world.frame(input,.03);
    expect(world.frame(input,.03)[3]).toBe(0);
  }
});
it("each launch needs a move and each target can be reached",()=>{
  for(const replay of trials.keys()) for(const i of [0,1,2]) {
    const {x,y,k,before} = voyage(i,replay);
    expect(lands(i,replay,before,false)).toBe(false);
    const at = (pos:number,count:number)=>scaledNeighbours(neighbourFixture,pos,y,count,1);
    if(i===0) expect([-.2,.2].some(p=>lands(i,replay,at(p,k),false))).toBe(true);
    if(i===1) expect(lands(i,replay,at(x,k+1),false)).toBe(true);
    if(i===2) {
      expect(lands(i,replay,before,true)).toBe(false);
      expect(neighbourFixture.some((_,j)=>lands(i,replay,at(x,j+1),true))).toBe(true);
    }
  }
});
