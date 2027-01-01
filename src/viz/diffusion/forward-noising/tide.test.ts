import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { alphaAt, fixtureIndex, forwardChain, noiseField, pixelTerms, portrait } from "./pixels";
import { bed, catchPlan, caught, planStart, pupil } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/forward-noising.wasm"));
for (const narrow of [0, 1]) it(`adds signed distances before clipping, narrow ${narrow}`, () => {
  const world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
  for (const [t, seed, i, schedule, chain, clean] of [[.15,19,fixtureIndex,0,0,0],[0,0,0,0,0,0],[1,999,255,1,0,0],[.5,19,fixtureIndex,0,0,0],[.67,83,181,1,1,0],[.97,0,8,0,1,1]]) {
    const {alpha,input} = bed(t,seed,1,schedule,chain);
    const expected = chain ? forwardChain(i,seed,t,schedule) : pixelTerms(portrait[i],noiseField(seed,true)[i],alphaAt(t,schedule));
    const values = [narrow,t,alpha,i,clean,1,...input,.6,t===.5?2:1,0,0,0,1000,500];
    let ink = world.frame(values,.016);
    for (let n = 0; n < 124 && ink[3]; n++) ink = world.frame(values,.016);
    expect(ink[3]).toBe(0);
    const [zero, joint, bead, tile, cup,,,,, clearance] = marksOf(ink);
    expect((cup.x-zero.x)/zero.v).toBeCloseTo(.6,5);
    expect(clearance.v/zero.v).toBeCloseTo(t===.5 ? 0 : .05,6);
    expect(Math.abs(bead.x-zero.x)).toBeLessThan(narrow ? 128 : 367);
    expect((joint.x-zero.x)/zero.v).toBeCloseTo(expected.signal,5);
    expect((bead.x-joint.x)/zero.v).toBeCloseTo(expected.noise,5);
    expect(bead.v).toBeCloseTo(expected.value,5);
    expect(tile.v).toBeCloseTo(clean ? portrait[i] : expected.value,5);
  }
});

it("starts clear of each goal and has a reachable catch for every replay", () => {
  for (let replay=0; replay<4; replay++) {
    const {target,time} = catchPlan(replay);
    expect(caught(pupil(0).value,target)).toBe(false);
    expect(Array.from({length:101},(_,i) => pupil(i/100)).some(p => caught(p.value,target))).toBe(true);
    expect(pupil(planStart(replay)).value).not.toBe(0);
    expect(pupil(.5).value).toBe(0);
    expect(caught(pupil(time).value,0)).toBe(false);
    expect(Array.from({length:41},(_,i) => i/20-1).some(cup => caught(pupil(time).value,cup))).toBe(true);
  }
});
