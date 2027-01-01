import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { deliveries, mail } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/messages.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("advances both strips together and only on a matched handoff", () => {
  for (const small of [0,1]) for (const a of [0,1]) for (const b of [0,1]) for (const turn of [0,1,2]) {
    const m=marksOf(world().frame([small,a,b,turn,0,...view],0));
    const { sender,arrived }=mail(a,b,turn);
    expect(m[6].v).toBe(arrived);
    for (const i of [0,1]) {
      expect(m[3*i+2].v).toBe(Number(arrived===2 || (arrived===1 && sender===i)));
      expect(m[3*i+1].v).toBe(arrived===2 ? 2 : ([a,b][i]^arrived));
    }
    if (!a && !b && turn) expect(m[5].x-m[2].x).toBe(small ? 42 : 88);
  }
});
it("every delivery starts blocked and has a working order", () => {
  for (let r=0;r<4;r++) for (const {a,b,sender,need} of deliveries(r)) {
    expect(mail(a,b,0).arrived).toBe(0);
    expect(mail(sender,1-sender,need)).toMatchObject({sender,arrived:need});
  }
});
