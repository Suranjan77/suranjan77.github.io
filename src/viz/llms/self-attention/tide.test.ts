import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { attention, keys, values, type Pair } from "./experiment";
import { names, read, share, trial } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/self-attention.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const start = attention(1,true,keys,values);
const input = (phone: boolean, query: number, weights: number[], v: Pair[]) =>
  [+phone, query, 0, ...weights, ...v.flat(), ...start.output, ...start.weights, 0, 0, 0, 0, 0, 0, 0, 1000, 500];

test("four replays of each round need a move and have a reachable lotus", () => {
  for (const round of [0,1,2]) for (let replay = 0; replay < 4; replay++) {
    const { hits, initial, v, k } = trial(round, replay);
    expect(hits(initial.output)).toBe(false);
    const wins = Array.from({length:9}, (_,i) => i-4).filter(x =>
      hits(attention(1,true,k,[[x,0], ...v.slice(1)]).output));
    expect(wins).toHaveLength(1);
    if (round === 1) {
      expect(wins[0]).toBe(v[0][0]);
      for (const query of [0,1,2,3]) for (const mask of [true,false]) {
        expect(hits(attention(query,mask,k,v).output)).toBe(mask && query === 1);
      }
    }
  }
});

test("Blood finds the weighted position, including at ties, mask, tiny weights and extremes", () => {
  const strong: Pair[] = [[4,4],[-4,-4],[4,-4],[-4,4]];
  for (const phone of [false,true]) for (const [query, causal, k, v] of [
    [1,true,keys,values], [0,true,keys,strong], [1,false,strong,strong],
    [3,true,keys,[[1.2,-2.3],[.6,.2],[-4,-4],[0,0]]], [3,true,keys,Array(4).fill([-4,4])],
    [2,false,keys,Array(4).fill([4,-4])], [1,true,trial(2,0).k,values],
  ] as [number,boolean,Pair[],Pair[]][]) {
    const { output, weights } = attention(query,causal,k,v);
    const m = marksOf(scene().frame(input(phone,query,weights,v),.016));
    const [o,x,y] = m.slice(34);
    expect(m[0].v).toBeCloseTo(output[0],5);
    expect(m[1].v).toBeCloseTo(output[1],5);
    expect(m[0].x).toBeCloseTo(o.x+(x.x-o.x)*output[0],3);
    expect(m[0].y).toBeCloseTo(o.y+(y.y-o.y)*output[1],3);
    const labels = names(weights.map((_,j) => m[22+2*j]), [m[0],m[2]], phone);
    weights.forEach((w,j) => {
      expect(m[22+2*j].y).toBeGreaterThan(0);
      if (w) expect((m[22+2*j].v / (phone ? 32 : 66)) ** 2).toBeCloseTo(w, 5);
      const at = m[21+2*j];
      expect(at.v).toBeCloseTo(w,6);
      expect(read(m.slice(34),at)).toEqual(v[j]);
      for (const other of labels.slice(0,j)) expect(Math.abs(other.x-labels[j].x) >= (phone ? 44 : 58) ||
        Math.abs(other.y-labels[j].y) >= (phone ? 22 : 28)).toBe(true);
    });
  }
  expect([0,.001,.999,1].map(share)).toEqual(["masked","<1%",">99%","100%"]);
});

test("a half share moves two units, rocks the plate and carries the support one unit", () => {
  const world = scene();
  const before = marksOf(world.frame(input(false,1,start.weights,values),.016));
  const after = input(false,1,start.weights,[[4,0], ...values.slice(1)]);
  for (let i=0;i<10;i++) world.frame(after,.016);
  const m = marksOf(world.frame(after,.016));
  expect(m[35].y).toBeGreaterThan(m[34].y);
  for (let i=0;i<112;i++) world.frame(after,.016);
  const ink = world.frame(after,.016), last = marksOf(ink);
  expect(ink[3]).toBe(0);
  expect(last[35].y).toEqual(last[34].y);
  expect(last[0].x-before[0].x).toBeCloseTo((last[21].x-before[21].x)/2);
  expect(last[22].v).toBe(before[22].v);
});

test("the painted lantern feet stay registered while the koi swim independently", () => {
  const model = scene(), request = input(false,1,start.weights,values);
  const first = marksOf(model.frame(request, .016));
  for (let i=0;i<60;i++) model.frame(request,.016);
  const ink = model.frame(request,.016), after = marksOf(ink);
  expect([...ink.slice(0,4)]).toEqual([0,0,48,0]);
  expect(first.slice(0,42)).toEqual(after.slice(0,42));
  expect(first.slice(42)).not.toEqual(after.slice(42));
  for (let j=0;j<4;j++) {
    expect(first[38+j].x).toEqual(first[21+j*2].x);
    expect(first[38+j].y).toEqual(first[21+j*2].y);
    expect(first[38+j].v).toEqual(first[22+j*2].v);
  }
});
