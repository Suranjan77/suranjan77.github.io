import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { bin, mm, order, press, train } from "./tide";
import { realPoints } from "./players";

function scene() {
  const bytes = readFileSync("public/tidefall/lessons/gans.wasm");
  const world = run(new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Exports);
  return (input: number[]) => {
    const values = [...input, 0, 0, 1000, 500];
    let ink = world.frame(values, .016);
    for (let i = 0; ink[3] && i < 125; i++) ink = world.frame(values, .016);
    expect(ink[3]).toBe(0);
    return marksOf(ink);
  };
}

test("only the stamp in the aperture is visible until the final sort", () => {
  for (const small of [false,true]) {
    const draw = scene();
    for (const patch of [{seen:0},{seen:7},{seen:18},{seen:18,b:2,d0:6,d1:-6,d2:6,optimal:1},
      {seen:18,a:-3,b:3,d0:-6,d1:6,d2:-6},{seen:18,a:-1.43,b:.81,d1:.456,optimal:1}]) {
      const state = {...order(1,0).start,...patch};
      const model = press(state);
      const marks = draw(model.input(small,false));
      expect(marks[0].v).toBeCloseTo(model.score(state.a),6);
      expect(marks[1].v).toBeCloseTo(model.score(state.b),6);
      const trays = marks.slice(-3);
      expect(trays.map(p => p.v)).toEqual(model.counts);
      model.run.fake.forEach((u,i) => {
        const original = marks[4+2*i], copy = marks[5+2*i];
        expect(original.v).toBeCloseTo(mm(realPoints[i])*marks[2].v,4);
        const visible = state.seen===18 || i===Math.max(0,state.seen-1);
        expect(copy.v).toBeCloseTo(visible ? mm(u)*marks[2].v : 0,4);
        if (state.seen===18) expect(Math.abs(copy.x-trays[bin(u)].x)).toBeLessThan(small ? 36 : 100);
      });
    }
  }
});

test("each order is possible and the checker learns without moving a single stamp", () => {
  for (let replay=0;replay<2;replay++) for (let i=0;i<3;i++) {
    const {start,u,win} = order(i,replay);
    expect(win(start)).toBe(false);
    const solved = i===1 ? {...start,...train(start,true)} : {...start,seen:18,b:i===0 ? u : -u};
    expect(win(solved)).toBe(true);
    if (i===1) {
      expect(press(solved).run.fake).toEqual(press(start).run.fake);
      expect(train(start,false)).toMatchObject({a:start.a,b:start.b});
    }
  }
});
