import { snapshotCase, snapshotGeneration } from "./model";
import { delivery, firstThrow, rink } from "./tide";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/particle-swarm.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("joins every switch combination in order, clipping only the final landing", () => {
  for (const phone of [false,true]) for (const [id,turn,point] of [[0,5,1],[1,0,0],[2,0,0],[3,0,0],[0,8,3],[3,3,2]]) {
    let swarm = snapshotCase(id);
    for (let i=0;i<turn;i++) swarm = snapshotGeneration(swarm,id,i,0).next;
    const sim = world();
    for (let mask=0;mask<8;mask++) {
      const {move,values} = rink(swarm,id,turn,point,mask);
      sim.reset();
      const m = marksOf(sim.frame([...values(phone,-5,false,false,false),...view],0));
      const read = (j: number) => [(m[j].x-m[4].x)/m[3].v,(m[4].y-m[j].y)/(m[3].v*m[4].v)];
      const sum = [...swarm[point].position];
      [move.inertia,move.personal,move.social].forEach((v,i) => {
        for (let j=0;j<2;j++) {
          sum[j] += v[j];
          expect(read(i)[j]).toBeCloseTo(sum[j],4);
          expect(read(3)[j]).toBeCloseTo(move.accepted[j],4);
        }
      });
    }
  }
});

it("sets up attainable targets and judges the final throw only after release", () => {
  for (const round of [0,1,2]) for (let replay=0;replay<4;replay++) {
    const {start,hit} = delivery(round,replay);
    const test = (mask: number, turn: number) => hit(firstThrow(start.caseId,mask).move.accepted,turn);
    expect(test(start.muted,0)).toBe(false);
    const masks = Array.from({length:8},(_,i) => i);
    expect(masks.some(n => test(n,round===2?1:0))).toBe(true);
    if (round===2) {
      expect(masks.some(n => !test(n,1))).toBe(true);
      expect(masks.some(n => test(n,0))).toBe(false);
    }
  }
});
