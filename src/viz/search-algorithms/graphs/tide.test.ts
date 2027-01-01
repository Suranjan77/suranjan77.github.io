import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { beginVisit, busMap, visitStop, type Visits } from "./model";
import { dispatch, follow, itinerary, length, squares, stops } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/graphs.wasm"));
function* casesFrom(j: Visits): Generator<Visits> {
  yield j;
  if (!j.paths.Harbour) for (const k of j.waiting) yield* casesFrom(visitStop(j, k));
}

const scene = () => run(new WebAssembly.Instance(wasm).exports as unknown as Exports, 23400);
const input = (j: Visits, phone = false) => [+phone, ...itinerary(j)];

it("keeps first parents, pegs, lights and the last check for every choice of waiting square", () => {
  for (const j of casesFrom(beginVisit("College"))) {
    const route = j.paths.Harbour?.slice(1) ?? [];
    const m = marksOf(scene().frame(input(j), 0));
    stops.forEach((stop, i) => {
      const path = j.paths[stop], [x,y] = squares[stop];
      expect(m[3*i]).toEqual({ x, y, v: path ? length(j, stop) : -1 });
      expect(m[3*i+1]).toEqual({
        x: stops.indexOf(path?.at(-2) ?? "College"),
        y: j.visited.includes(stop) ? 1 : path ? 2 : 0,
        v: +route.includes(stop),
      });
      expect(m[3*i+2].x).toBe(+!!path);
    });
    expect([m[21].x,m[21].y]).toEqual(squares[route.length ? "College" : j.visited.at(-1)!]);
    expect(m[22].v).toBe(+!!route.length);
  }
});

it("only walks real lanes, even when a second press comes during the first run", () => {
  const world = scene(), start = beginVisit("College");
  world.frame(input(start), .016);
  const market = visitStop(start, "Market");
  const running = marksOf(world.frame(input(market), .20));
  expect(running[21].x).toBeLessThan(squares.College[0]);
  expect(running[21].x).toBeGreaterThan(squares.Market[0]);
  expect(running[9].v).toBe(-1);
  const other = visitStop(market, "Park"), data = input(other);
  expect(data.slice(52)).toEqual([1,1,0,0,2,1]);
  expect(marksOf(world.frame(data,.016))[21].x).toBeLessThan(running[21].x);
  for (const j of casesFrom(start)) {
    const legs = input(j).slice(52);
    let from = stops[0];
    const checks = [from];
    for (let i = 0; i < legs.length; i += 2) {
      const to = stops[legs[i]];
      expect(busMap[from]).toContain(to);
      if (legs[i+1]) checks.push(to);
      from = to;
    }
    expect(checks).toEqual(j.visited);
  }
});

it("lights each saved link from Harbour back to College, hoists last, then rests exactly like reduced motion", () => {
  const start = beginVisit("College");
  for (const phone of [false,true]) for (const j of casesFrom(start)) {
    const world = scene(), data = input(j, phone);
    world.frame(input(start, phone), .016);
    const route = j.paths.Harbour?.slice(1).reverse() ?? [];
    const lit = new Set<number>();
    let ink = world.frame(data,.016);
    for (let t = 0; ink[3] && t < 640; t++) {
      const marks = marksOf(ink);
      for (const stop of route) {
        const i = stops.indexOf(stop);
        if (marks[3*i+1].v === 1) lit.add(i);
      }
      if (marks[22].v) expect(lit.size).toBe(route.length);
      ink = world.frame(data,.025);
    }
    expect([...lit]).toEqual(route.map(stop => stops.indexOf(stop)));
    expect(ink[3]).toBe(0);
    const settled = marksOf(ink).slice(0,23);
    expect(marksOf(world.frame(data,.05)).slice(0,23)).toEqual(settled);
    world.frame(input(start),.016);
    world.frame(data,.016);
    const still = world.frame(data,0);
    expect(still[3]).toBe(0);
    expect(marksOf(still).slice(0,23)).toEqual(settled);
    expect(marksOf(scene().frame(data,.016)).slice(0,23)).toEqual(settled);
  }
});

it("every replay starts open, with a real choice on the final run", () => {
  for (let replay = 0; replay < 4; replay++) for (let i = 0; i < 3; i++) {
    const { start, won } = dispatch(replay, i);
    expect(won(start)).toBe(false);
    expect([...casesFrom(start)].some(won)).toBe(true);
    if (i === 2) expect(start.waiting.map(k => won(follow(start, k))).sort()).toEqual([false, true]);
  }
  expect(dispatch(1, 1).won(follow(beginVisit("College"), "Park"))).toBe(false);
});


it("visits Harbour and runs home along the lit first parents on both roads", () => {
  const start = beginVisit("College");
  for (const stop of start.waiting) {
    const j = follow(start,stop), world = scene(), data = input(j);
    world.frame(input(start),.016);
    const path = j.paths.Harbour!.slice().reverse();
    let next = 0;
    for (let t=0; t<600; t++) {
      const ink = world.frame(data,.016), m = marksOf(ink);
      if (next<path.length) {
        const [x,y] = squares[path[next]];
        if (Math.hypot(m[21].x-x,m[21].y-y)<1) {
          if (next) expect(m[3*stops.indexOf(path[next-1])+1].v).toBeGreaterThan(.98);
          next++;
        }
      }
      if (!ink[3]) break;
    }
    expect(next).toBe(path.length);
  }
});

it("keeps the bay bounded for ten minutes without waking a settled lesson", () => {
  const world = scene(), data = input(follow(beginVisit("College"),"Market"));
  const still = world.frame(data,0).slice();
  expect(world.frame(data,0)).toEqual(still);
  const lesson = marksOf(still).slice(0,23);
  let crest=0, roll=0, elapsed=0;
  for (let frame=0; frame<12000; frame++) {
    const start=performance.now(), ink=world.frame(data,.05);
    elapsed+=performance.now()-start;
    if (ink[3]) throw Error("Ambient motion changed the lesson");
    if (frame%20) continue;
    for (let i=12; i<11212; i++) crest=Math.max(crest,Math.abs(ink[i]));
    const m=marksOf(ink);
    expect(m.slice(0,23)).toEqual(lesson);
    for (let i=23; i<34; i++) roll=Math.max(roll,Math.abs(m[i].v));
    expect(Math.abs(m[34].x)).toBeLessThan(.85);
    expect(Math.abs(m[34].y)).toBeLessThan(1.5);
    expect(m.slice(36).every(p => Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.v))<2)).toBe(true);
  }
  console.log("graphs ms/frame, peak height, roll",elapsed/12000,crest,roll);
  expect(crest).toBeGreaterThan(1);
  expect(crest).toBeLessThan(6);
  expect(roll).toBeGreaterThan(.01);
  expect(roll).toBeLessThan(.36);
  const frozen=world.frame(data,0).slice();
  expect(world.frame(data,0)).toEqual(frozen);
  expect(marksOf(frozen).slice(0,23)).toEqual(lesson);
},30000);
