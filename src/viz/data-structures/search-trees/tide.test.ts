import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { levels, makeTree, nodePath } from "./model";
import { balanced, call, chimes, keys } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/search-trees.wasm"));
const tower = () => run(new WebAssembly.Instance(wasm).exports as unknown as Exports);

it("sets the alarm lanes, flights and check numbers from the model", () => {
  for (const phone of [false,true]) for (const order of [keys, keys.toReversed(), balanced, [], [3,7,1,4,6], [7,1,6,2,5,3,4]]) {
    const world = tower(), tree = makeTree(order);
    for (const look of order.length ? order : [0]) {
      const { gates, deep, input } = chimes(order,look);
      const ink = world.frame(input(phone,0),0), m = marksOf(ink);
      const path = nodePath(tree,look);
      expect(ink[3]).toBe(0);
      expect(deep).toBe(levels(tree));
      expect(keys.filter(k => {
        const [n,a,b] = gates[k-1];
        return n && look>=a && look<=b;
      }).sort((a,b) => gates[a-1][0]-gates[b-1][0])).toEqual(path);
      let next = 30;
      for (const k of keys) {
        const [cap, floor, swing, flight] = m.slice(4*(k-1),4*k);
        expect(cap.x).toBeCloseTo((phone?180:500)+(k-4)*(phone?52.2:116),4);
        expect(floor.x).toBe(cap.x);
        if (!order.includes(k)) {
          expect(floor.v).toBe(0);
          continue;
        }
        const route = nodePath(tree,k), parent = route.at(-2);
        expect(floor.v).toBe(route.length);
        expect(floor.y).toBe(391-43*route.length);
        expect(flight.x).toBe(parent ?? 0);
        expect(swing.v).toBe(path.includes(k) ? path.indexOf(k)+1 : -1);
        for (let i=0;i<flight.y;i++) {
          const step=m[next++], f=(i+.5)/flight.y;
          expect(step.v).toBe(0);
          expect(step.y).toBeCloseTo(floor.y+43*(1-f),4);
          if (parent) {
            const from=m[4*(parent-1)+1];
            expect(step.x).toBeCloseTo(from.x+f*(floor.x-from.x),4);
          }
        }
      }
      expect(m).toHaveLength(next);
      expect(m[29].x).toBe(path.length);
      expect(m[28].y).toBe(391-43*path.length);
      if (look) expect(Math.abs(m[28].x-m[4*(look-1)].x)).toBeCloseTo(phone?19:42,4);
    }
  }
});

it("hauls, unfolds, stops at each check and swings only the match, then agrees with an instant jump", () => {
  for (const phone of [false,true]) for (const [order,look] of [[keys,7],[balanced,1],[[7,1,6,2,5,3,4],4],[[4],4]] as const) {
    const world=tower(), values=chimes([...order],look).input(phone,1);
    world.frame(chimes([],0).input(phone,0),0);
    const path=nodePath(makeTree(order),look);
    const seen=new Set<number>(), swung=new Set<number>(), stirred=new Set<number>();
    let ink=world.frame(values,.016), rising=false, building=false;
    for(let n=0;n<850 && ink[3];n++) {
      const m=marksOf(ink);
      rising ||= m[4*(look-1)+1].y>391;
      building ||= m.slice(30).some(step=>step.v>0 && step.v<1);
      for(const k of order) {
        const state=m[4*(k-1)+2];
        if(state.v>0) seen.add(k);
        if(Math.abs(state.x)>.05) swung.add(k);
        if(Math.abs(state.y)>.05) stirred.add(k);
        if(state.v<0) expect(m[29].x).toBeGreaterThanOrEqual(1);
      }
      ink=world.frame(values,.016);
    }
    expect(ink[3]).toBe(0);
    expect(rising && building).toBe(true);
    expect([...seen]).toEqual(path);
    expect([...stirred]).toEqual(path);
    expect([...swung]).toEqual([look]);
    const settled=marksOf(ink);
    expect(settled).toEqual(marksOf(tower().frame(values,0)));
    expect(world.frame(chimes([...order],look).input(phone,2),.016)[3]).toBe(1);
    expect(marksOf(world.frame(values,0))).toEqual(settled);
  }
});

it("rules out a whole branch at the fork, before visiting the next bell", () => {
  const world = tower();
  world.frame(chimes(balanced,1).input(false,0),0);
  const values = chimes(balanced,7).input(false,1);
  const states = new Map<number, number[]>();
  for (let frame=0; frame<300; frame++) {
    const ink = world.frame(values,.016), m = marksOf(ink);
    states.set(m[29].x, keys.map(k => m[4*(k-1)+2].v));
    if (!ink[3]) break;
  }
  expect(states.get(0)).toEqual([0,0,0,0,0,0,0]);
  expect(states.get(1)).toEqual([-1,-1,-1,1,0,0,0]);
  expect(states.get(2)).toEqual([-1,-1,-1,1,-1,2,0]);
  expect(states.get(3)).toEqual([-1,-1,-1,1,-1,2,3]);
});

it("every replay needs a move and can be won", () => {
  for (let replay = 0; replay < 6; replay++) for (let round = 0; round < 3; round++) {
    const { start, won, target, load } = call(replay, round);
    expect(won(start, start.at(-1) ?? 0)).toBe(false);
    expect(keys.some(k => won(round === 0 ? start : round === 1 ? balanced : load(k), target))).toBe(true);
    if (round === 2) expect(won(load(target), target)).toBe(false);
  }
});

it("keeps ten minutes of weather bounded without waking a completed search", () => {
  const world=tower(), input=chimes(balanced,7).input(false,1,3);
  const frozen=world.frame(input,0).slice(), settled=marksOf(frozen);
  expect(frozen[12+1]).toBe(3);
  let peak=0, changed=false, hop=false;
  for(let i=0;i<36000;i++){
    const ink=world.frame(input,1/60);
    if(ink[3]) throw Error("The weather restarted the clock");
    for(let j=12;j<524;j++) peak=Math.max(peak,Math.abs(ink[j]));
    if(i===90) changed=ink[12+152]!==frozen[12+152] && ink[12+41]!==frozen[12+41];
    if(ink[12+17]<-8) hop=true;
    if(i%3600===0) expect(marksOf(ink)).toEqual(settled);
  }
  expect(peak).toBeLessThan(300);
  expect(changed && hop).toBe(true);
  expect(world.frame(input,0)).toEqual(frozen);
  expect(world.frame(input,0)).toEqual(frozen);
});

it("looks, reaches, pulls and releases, sending the rooks into flight only on the strike", () => {
  const world=tower(), values=chimes(balanced,7).input(false,1);
  world.frame(chimes(balanced,1).input(false,0),0);
  const poses=new Set<number>();
  let flying=false, rebound=false;
  for(let i=0;i<400;i++){
    const ink=world.frame(values,.02), m=marksOf(ink);
    if(m[29].x===3) poses.add(Math.abs(m[28].v));
    if(ink[12+18]>=3){
      expect(m[29].v).toBeGreaterThan(0);
      flying=true;
    }
    if(m[29].v>.25 && m[26].x<-.04) rebound=true;
    if(!ink[3]){
      expect(ink[12+18]).toBeLessThan(3);
      break;
    }
  }
  expect([...poses]).toEqual([7,6,8,9,1]);
  expect(flying && rebound).toBe(true);
  const brighter=world.frame(chimes(balanced,7).input(false,1,1),.02);
  expect(brighter[3]).toBe(0);
  expect(brighter[13]).toBeGreaterThan(0);
});
