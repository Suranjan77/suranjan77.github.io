import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { deadline, lockTime, schedule, urgentTime } from "./model";
import { shift } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/deadlines.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const input = (phone: boolean, work: number, loan: boolean, hold = false) =>
  [+phone,work,+loan,+hold,deadline,0,0,0,0,1000,500];

test("every load keeps the file key, crown, work and finish on the same running scale", () => {
  const world = scene();
  for (const phone of [true,false]) for (const loan of [false,true]) for (let work=0;work<=75;work++) {
    world.reset();
    const m = marksOf(world.frame(input(phone,work,loan),0));
    const [grip,crown,low,urgent,end,key,zero] = m;
    const {release,finish} = schedule(work,loan);
    const unit = (m[10].x-zero.x)/100, x = (t:number) => zero.x+t*unit;
    expect(grip.x).toBe(x(work+(loan ? finish : 0)));
    expect(grip.x-m[13].x).toBe(work*unit);
    expect(m[13].v).toBe(unit);
    expect(low.v).toBe(release-lockTime);
    expect(key.x).toBe(low.x);
    expect(key.v).toBe(release);
    expect(urgent.x).toBe(x(release+urgentTime/2));
    expect(crown.x).toBe(loan ? low.x : urgent.x);
    expect(end.x).toBe(x(finish));
    expect(end.v).toBe(finish);
    expect(m[11].x).toBe(x(75));
    expect(m[12].x).toBe(end.x);
    expect(Math.sign(end.x-m[11].x)).toBe(Math.sign(finish-deadline));
  }
});

test("the hoist clears Medium and settles without separating Low and Urgent", () => {
  const world = scene();
  world.frame(input(false,73,false),0);
  for (const [lend, held] of [[true,false],[false,false],[false,true],[false,false]]) {
    for (let i=0;i<120;i++) {
      const ink = world.frame(input(false,73,lend,held),1/60);
      const m = marksOf(ink);
      expect(m[4].v-m[2].v).toBeCloseTo(24,4);
      if (m[14].x < m[0].x-.01 && m[4].x > m[13].x+.01) expect(m[14].v).toBeCloseTo(116);
      if (i === 119) expect(ink[3]).toBe(0);
    }
  }
});

test("a new shift needs a move, and each replay has an exact solution", () => {
  for (const round of [0,1,2]) for (let replay=0;replay<4;replay++) {
    const {start,target,wins} = shift(round,replay);
    expect(wins(schedule(start.medium,!!start.lend),false)).toBe(false);
    if (round === 0) expect(wins(schedule(start.medium,true),false)).toBe(true);
    else {
      const load = target-lockTime-urgentTime;
      expect(load).toBeGreaterThanOrEqual(0);
      expect(load).toBeLessThanOrEqual(75);
      for (const diff of [-1,0,1]) expect(wins(schedule(load+diff,false),true)).toBe(diff===0);
      if (round === 2) expect(wins(schedule(load,false),false)).toBe(false);
    }
  }
});
