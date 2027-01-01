import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { twoPointPosterior } from "./posterior";
import { balanced, trial } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/score-and-denoising.wasm"));
for (const small of [0,1]) it(`balances both posterior loads, narrow ${small}`, () => {
  const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
  for (const [y,sigma,log] of [[.15,.6,0],[0,2,1],[-3,.25,0],[3,2,1],[-.37,.85,0],[0,.6,0]]) {
    const input = [small,y,sigma,log,0,0,0,.65,1,0,0,1000,500];
    let ink = world.frame(input,.016);
    for(let n=0;n<125 && ink[3];n++) ink = world.frame(input,.016);
    expect(ink[3]).toBe(0);
    const [left,right,ball,pivot,rule,mean,score,angle,notch] = marksOf(ink);
    expect((notch.x-rule.x)/rule.v).toBeCloseTo(.65,5);
    expect(notch.v/rule.v).toBeCloseTo(.03,6);
    const p = twoPointPosterior(y,sigma);
    expect(left.v).toBeCloseTo(p.left,6);
    expect(right.v).toBeCloseTo(p.right,6);
    expect((ball.x-rule.x)/rule.v).toBeCloseTo(y,5);
    expect((pivot.x-rule.x)/rule.v).toBeCloseTo(p.mean,5);
    expect((mean.x-ball.x)/rule.v).toBeCloseTo(p.score*sigma*sigma,5);
    expect(score.v).toBeCloseTo(p.score,5);
    expect(angle.v).toBe(0);
  }
});

it("can reach each dock and crest and place the support before release", () => {
  for (let i=0;i<4;i++) {
    const {goal,mean,wind} = trial(i);
    expect(balanced(goal,0)).toBe(false);
    expect(Array.from({length:601},(_,j)=>twoPointPosterior(j/100-3,.6)).some(p=>balanced(p.mean,goal))).toBe(true);
    expect(wind).toBeGreaterThan(1);
    expect(wind).toBeLessThanOrEqual(2);
    expect(twoPointPosterior(.4,.6).mean).not.toBe(0);
    expect(twoPointPosterior(0,wind).mean).toBe(0);
    expect(balanced(0,mean)).toBe(false);
    expect(balanced(Math.round(mean*100)/100,mean)).toBe(true);
  }
});
