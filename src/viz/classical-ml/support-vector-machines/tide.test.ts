import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/support-vector-machines.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];
import { marginFixture, projectContacts, trainSvm, weights } from "./model";
import { delivery, fits, survey } from "./tide";

it("measures normal distances, shifted margins and soft coefficients at the actual pegs",()=>{
  for(const small of [0,1]) for(const [extra,angle,offset,mode,penalty] of [[4,0,0,0,1],[1,0,.6,0,1],[-3,-90,-1.5,0,.05],[4,90,1.5,0,2],[1.45,23,.05,0,.7],[-2.5,0,0,1,1],[-3,0,0,1,.05],[.35,0,0,1,2]]) {
    const s = survey({extra,angle,offset,mode,penalty,reference:4});
    const [left,right,road,...pins] = marksOf(scene().frame([small,extra,s.normal,offset,mode,s.gap,s.mid,4,0,extra,0,...s.rows.map(p=>p.alpha),...view],0));
    const u=small?40:106, points=marginFixture(extra);
    const model=trainSvm(points,{id:"linear",gamma:1,degree:1},penalty);
    const gap=mode?2/Math.hypot(...weights(model)):projectContacts(points,angle).gap;
    expect(road.v).toBeCloseTo(gap,4);
    expect(Math.hypot(left.x-right.x,left.y-right.y)/u).toBeCloseTo(Math.abs(gap),4);
    for(const [i,p] of points.entries()) {
      expect(pins[i].x).toBeCloseTo((small?160:447)+p.x*u,3);
      expect(pins[i].y).toBeCloseTo(250-p.y*u,3);
      if(s.open) expect(pins[i].v).toBeCloseTo(s.rows[i].margin,4);
      if(mode) expect(s.rows[i].held).toBe(model.alpha[i]>1e-7);
    }
  }
});
it("fits the float only after moving a limit, turning or planting",()=>{
  for(let replay=0;replay<3;replay++) for(const round of [0,1,2]){
    const {target,extra,angle}=delivery(round,replay);
    expect(fits(round,replay,extra,angle,false)).toBe(false);
    expect(fits(round,replay,target-2,0,true)).toBe(true);
    if(round===2) expect(fits(round,replay,extra,angle,true)).toBe(false);
  }
});
