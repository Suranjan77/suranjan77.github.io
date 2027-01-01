import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { tokenLoss } from "./experiment";
import { first, input, safe, vessels } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/next-token-training.wasm"));
const machine = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [true, false]) for (const chances of [first, [1, .01, .25], [.37,.73,.04]]) {
  it(`shares only the scored oil for ${chances} on phone ${phone}`, () => {
    for (const seen of [0, 1, 3]) for (const masked of [true, false]) {
      const live = tokenLoss(chances, chances.map((_, i) => !masked && i < seen));
      const world = machine();
      const frame = (share: boolean) => marksOf(world.frame([...input(phone, chances, seen, 0, masked, true, share, 0, false), ...view], .016));
      const before = frame(false);
      expect(before[12].v).toBeCloseTo(live.mean ?? -1, 5);
      for (const i of [0, 1, 2]) {
        const wick = before[4*i+2], floor = before[4*i+3];
        expect((floor.y-wick.y)/floor.v).toBeCloseTo(live.terms[i] ?? 0, 5);
      }
      if (seen !== 3 || masked) continue;
      for (let step = 0; step <= 100; step++) {
        const now = frame(true), fills = [2, 6, 10].map(i => now[i].v);
        expect(fills.reduce((a,b) => a+b)).toBeCloseTo(live.sum, 5);
        if (step===100) for (const v of fills) expect(v).toBeCloseTo(live.mean!, 5);
      }
    }
  });
}

it("requires a real pour and only one boost rescues the lamps", () => {
  for (let replay=0; replay<6; replay++) vessels(replay).forEach(({start,limit},i) => {
    expect(safe(start,i ? 3 : 1,false,false,limit)).toBe(false);
    expect(safe(start,3,true,true,limit)).toBe(false);
    if (!i) expect(safe(start,3,true,false,limit)).toBe(true);
    if (i === 1) {
      expect(safe(start,3,true,false,limit)).toBe(false);
      expect(safe(start.map(p => p === .1 ? .8 : p),3,true,false,limit)).toBe(true);
    }
    if (i === 2) expect(start.filter((_,k) => safe(start.map((p,j) => j === k ? p+.2 : p),3,true,false,limit))).toEqual([.05]);
  });
});
