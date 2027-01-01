import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { deal, pairsOf, pairsState, remaining, traysState, type Pair } from "./model";
import { filed, packInput, shifts } from "./tide-counting";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/counting-work.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0,0,1000,500];

test("each replay needs a move and has a winning hand, tray sequence and bell height", () => {
  for (let replay = 0; replay < 30; replay++) {
    const { n, pairs, deck, rings } = shifts(replay);
    expect(pairsState(4,pairs).found).toBe(false);
    const left = remaining(4,pairs);
    expect(left).toHaveLength(1);
    expect(pairsState(4,[...pairs,...left]).found).toBe(true);
    const puts = deck.numbers.map((value,card) => ({card,tray:value%10}));
    expect(filed(deck,[]).won).toBe(false);
    expect(filed(deck,puts.slice(0,7)).won).toBe(false);
    expect(filed(deck,puts).won).toBe(true);
    expect(filed(deck,puts).comparisons).toBeLessThan(28);
    expect(filed(deck,[...puts.slice(0,7),{card:7,tray:(puts[7].tray+1)%10}]).won).toBe(false);
    expect(rings(3)).toBe(false);
    expect(Array.from({length:17},(_,i) => i+1).filter(rings)).toEqual([n-1]);
  }
});

function bricks(ink: Float32Array) {
  const dyes = [];
  for (let i=0;i<ink[0];i++) dyes.push(ink[12+i*16+13]);
  return [dyes.filter(x=>x===0xc0bdaa).length,dyes.filter(x=>x===0xb83e20 || x===0xde6030).length];
}

test("one solid per comparison including repeats, with the reference on the other pallet", () => {
  for (const phone of [false,true]) for (const n of [4,8,10,16]) {
    const repeat: Pair[] = [[0,1],[1,0],[0,1]];
    const old = n === 4 ? 6 : pairsOf(n/2);
    for (const tries of [[],repeat,[...repeat,...remaining(n,repeat)]]) {
      const input = packInput(phone,deal(n,null),tries,null,null,old,0,false);
      const ink = scene().frame([...input,...view],.016), marks = marksOf(ink);
      expect(bricks(ink)).toEqual([old,tries.length]);
      expect(marks[0].v).toBe(old);
      expect(marks[2].v).toBe(pairsState(n,tries).comparisons);
    }
  }
});

test("the actual drawer contents produce the bricks, including split twins and a single crowded drawer", () => {
  for (const phone of [false,true]) for (const n of [8,16,32]) {
    const deck = deal(n,[Math.floor(n/3),n-1],40+n);
    for (const mode of ["all","correct","split","odd"]) {
      const puts = deck.numbers.map((value,card) => ({card,tray:mode === "all" ? 0 : mode === "split" && card === n-1 ? (1+value)%10 : value%10}));
      if (mode === "odd") puts.splice(7);
      const state = traysState(deck.numbers,puts), model = scene();
      const run = (length: number) => model.frame([...packInput(phone,deck,[],null,puts.slice(0,length),pairsOf(n),0,state.found !== null),...view],.016);
      expect(marksOf(run(0))[2].v).toBe(0);
      for(let i=0;i<200;i++) run(n);
      const ink = run(n), marks = marksOf(ink);
      expect(ink[3]).toBe(0);
      expect(bricks(ink)).toEqual([pairsOf(n),state.comparisons]);
      expect(marks[2].v).toEqual(state.comparisons);
      expect(marks.slice(4,14).map(m=>m.v)).toEqual(state.trays.map(t=>t.length));
      expect(marks.at(-1)?.v).toBe(+!!state.found);
    }
  }
});

test("the bell rises to the last course and the tray card really travels", () => {
  const cards = scene(), deck = shifts(0).deck;
  const move = (file: boolean) => marksOf(cards.frame([...packInput(false,deck,[],null,file ? [{card:0,tray:0}] : [],28,0,false),...view],.016))[14];
  const start = move(false), mid = move(true);
  for (let i=0;i<25;i++) move(true);
  const end = move(true);
  expect(mid.x).toBeLessThan(start.x);
  expect(mid.x).toBeGreaterThan(end.x);
  expect(end.y).toBeGreaterThan(start.y);
  for (const height of [1,7,17]) {
    const ink = scene().frame([...packInput(false,deck,remaining(8,[]),null,null,6,height,false),...view],.016);
    expect(marksOf(ink)[3].v).toBe(Math.max(7,height));
    expect(marksOf(ink)[2].v).toBe(28);
  }
});
