import { breedMasks, maskPopulation } from "./model";
import { flipsOf, loom, order, slots } from "./tide";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/genetic-algorithm.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("keeps parentage, inherited bits and flipped faces aligned", () => {
  for (const phone of [true,false]) for (const [a,b,cut,bits] of [[0,1,2,0],[0,1,2,16],[2,2,1,255],[4,7,7,106]]) {
    const first = maskPopulation[a], second = maskPopulation[b], flips = flipsOf(bits);
    const child = breedMasks(first,second,cut,flips);
    const m = marksOf(world().frame([...loom(phone,first,second,cut,flips,false,false,false),...view],0));
    expect(m[16].v).toBe(cut);
    expect(m[16].x).toBeCloseTo((m[cut-1].x+m[cut].x)/2);
    slots.forEach(i => {
      const bobbin = m[(i < cut ? 0 : 8)+i], stitch = m[17+2*i], face = m[18+2*i];
      expect(stitch.x).toBe(bobbin.x);
      expect(stitch.v).toBe(+child.inherited[i]);
      expect(face.v).toBe(+child.child[i]);
    });
  }
});

it("every order needs a change and has a legal pattern", () => {
  for (const round of [0,1,2]) for (const replay of [0,1,2,3]) {
    const { start, won } = order(round,replay);
    const dress = (cut: number, bits: number) => breedMasks(maskPopulation[start.a],maskPopulation[start.b],cut,flipsOf(bits)).child;
    expect(won(dress(start.cut,0),start.phase)).toBe(false);
    const patterns = slots.slice(1).flatMap(k => slots.map(i => dress(round === 1 ? start.cut : k,round ? 1 << i : 0)));
    expect(patterns.some(mask => won(mask,round === 2 ? 2 : 0))).toBe(true);
    if (round === 2) {
      expect(patterns.some(mask => won(mask,0))).toBe(false);
      expect(patterns.some(mask => !won(mask,2))).toBe(true);
    }
  }
});
