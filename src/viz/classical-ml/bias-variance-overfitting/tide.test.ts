import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/bias-variance-overfitting.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];
import { fitByQr, makeSample, predict, predictionError, sampleSeed, truth } from "./model";
import { challenge, hours, safe, warmth } from "./tide";

function values(degree: number, x: number, seed: number) {
  return Array.from({ length: 12 }, (_, i) => warmth(predict(fitByQr(makeSample(sampleSeed(seed, i), 15), degree), x)));
}

it("conserves the sum as the equal vessels find the mean, even beyond the windows", () => {
  for (const narrow of [0, 1]) for (const [degree, x, seed] of [[3,.8,0], [0,-1,8], [12,1,8], [7,.37,8], [-1,0,0]]) {
    const a = degree < 0 ? [1,3] : values(degree,x,seed), target = degree < 0 ? 2 : warmth(truth(x));
    const { mean, variance } = predictionError(a, target);
    const world = scene(), frame = (open: number) => marksOf(world.frame([narrow,x,target,open,0,0,1,a.length,...a,...a,...view], .03));
    const start = frame(0);
    expect(start[0].v).toBeCloseTo(mean, 3);
    expect(start[1].v).toBeCloseTo(target, 4);
    expect(start[2].v).toBeCloseTo(x, 4);
    expect(start[3].v).toBeCloseTo(variance, 0);
    a.forEach((v,i) => expect(start[4+i].v).toBeCloseTo(v, 3));
    for (let step = 0; step < 55; step++) {
      const water = frame(1).slice(4,4+a.length);
      expect(water.reduce((sum,p) => sum + p.v,0) / a.length).toBeCloseTo(mean,3);
      if (step === 54) water.forEach(p => expect(p.v).toBeCloseTo(mean,3));
    }
  }
});

it("every start needs a move and every watch can be saved", () => {
  for (const replay of hours.keys()) for (const round of [0,1,2]) {
    const { degree,x } = challenge(round,replay), target = warmth(truth(x));
    expect(safe(round,values(degree,x,0),target,round===1)).toBe(false);
    expect(safe(round,values(round ? 3 : degree,x,0),target,true)).toBe(true);
    if (round===2) expect(safe(round,values(degree,x,0),target,true)).toBe(false);
  }
});
