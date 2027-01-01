import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { task, weave } from "./tide";
import { means, posteriorDraw } from "./posterior";

function scene() {
  const bytes = readFileSync("public/tidefall/lessons/autoencoders-vae.wasm");
  const world = run(new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Exports);
  return (input: number[]) => {
    const values = [...input, 0, 0, 1000, 500];
    let ink = world.frame(values, .016);
    for (let i = 0; ink[3] && i < 125; i++) ink = world.frame(values, .016);
    expect(ink[3]).toBe(0);
    return marksOf(ink);
  };
}

test("the shuttle follows the sampled offset, including a zoomed or centred view", () => {
  const base = task(0,0).start;
  for (const small of [false,true]) {
    const draw = scene();
    for (const change of [{ex:0,ey:0,sx:.25,sy:.25}, {ex:1,ey:-1,sy:2}, {ex:-4,ey:4,sx:2,sy:2,kept:1}, {ex:3,ey:-2,sample:0},
      {ex:1.127,ey:-.283,sy:1.65,sx:.35,glyph:3}, {priorMean:1,sx:1,sy:1}]) {
      const state = {...base,...change};
      const {input} = weave(state);
      const [pin, origin, elbow, spread] = draw(input(small,[0,0],false)).slice(-4);
      const {offset} = posteriorDraw(means[state.glyph],[state.sx,state.sy],state.sample ? [state.ex,state.ey] : [0,0]);
      expect((pin.x-origin.x)/pin.v).toBeCloseTo(offset[0],5);
      expect((origin.y-pin.y)/pin.v).toBeCloseTo(offset[1],5);
      expect(elbow.x).toBeCloseTo(pin.x);
      expect((spread.x-origin.x)/pin.v).toBeCloseTo(state.sx,5);
      expect((origin.y-spread.y)/pin.v).toBeCloseTo(state.sy,5);
    }
  }
});

test("the gold eye is reachable on every cast", () => {
  for (let i=0;i<3;i++) for (let k=0;k<3;k++) {
    const {start,target:[x,y],win} = task(i,k);
    expect(win(start,true)).toBe(false);
    const solution = i ? {...start,sx:x,sy:y/start.ey} : {...start,ex:2*x,ey:2*y};
    expect(win(solution,true)).toBe(true);
    expect(win(solution,false)).toBe(i!==2);
  }
});
