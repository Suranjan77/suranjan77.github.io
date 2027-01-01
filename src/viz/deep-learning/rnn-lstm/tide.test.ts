import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { memoryTrace } from "./intervention";
import { round } from "./tide";

function scene() {
  const bytes = readFileSync("public/tidefall/lessons/rnn-lstm.wasm");
  const world = run(new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Exports);
  return (input: number[]) => {
    const values = [...input, 0, 0, 1000, 500];
    let ink = world.frame(values, .016);
    for (let i = 0; ink[3] && i < 125; i++) ink = world.frame(values, .016);
    expect(ink[3]).toBe(0);
    return marksOf(ink);
  };
}

test("flame height and oil depth share a scale through shut, drain and bypass", () => {
  for (const small of [false,true]) {
    const draw = scene(), unit = small ? 87 : 129;
    for (const [f,t,mode] of [[.8,3,0],[.8,3,1],[.8,3,2],[0,1,0],[1,6,1],[.55,4,3],[.9,5,1]]) {
      const marks = draw([+small,f,t,mode,+(f===.9),0,0,0]);
      memoryTrace(f,t,mode).forEach(({c,h},i) => {
        const [wick,tank,tip,oil] = marks.slice(4*i);
        expect(wick.v).toBeCloseTo(h,6);
        expect(tank.v).toBeCloseTo(c,6);
        expect((wick.y-tip.y)/unit).toBeCloseTo(h,5);
        expect((tank.y-oil.y)/unit).toBeCloseTo(c,5);
      });
    }
  }
});

test("all three runs start unwon with a reachable band", () => {
  for (let k=0;k<3;k++) for (let i=0;i<3;i++) {
    const {start,win} = round(i,k);
    expect(win(start,true)).toBe(false);
    const solution = {...start, mode: i===1 ? 3 : 1, f: i===2 ? [.8,.85,.9][k] : start.f};
    expect(win(solution,true)).toBe(true);
    expect(win(solution,false)).toBe(i!==2);
  }
});
