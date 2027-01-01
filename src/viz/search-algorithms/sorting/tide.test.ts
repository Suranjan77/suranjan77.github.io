import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { cargo, ferry } from "./draw";
import { moveCard, total } from "./model";
import { cells, job, machine, ordered, sorts } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/sorting.wasm"));
const harbour = () => run(new WebAssembly.Instance(wasm).exports as unknown as Exports, cells);
const decks = ["47281536", "12345678", "87654321", "23456781", "81234567", "26385417", "21345678"];

it("places the same eight cargoes and charges each check, including the one that stops insertion", () => {
  for (const phone of [true, false]) for (const deck of decks) {
    const cards = [...deck].map(Number), world = harbour();
    const rows = sorts(cards);
    for (let pass = 0; pass <= 7; pass++) {
      const max = pass ? Math.max(...rows.map(row => row[pass - 1].compares)) : 0;
      for (let check = 0; check <= max; check++) {
        const ink = world.frame(machine(cards, pass, 0, 0, phone, false, 1, false, check), 0);
        expect(ink[3]).toBe(0);
        const marks = marksOf(ink);
        expect(marks.slice(0, 8).sort((a,b) => a.x - b.x).map(x => x.v)).toEqual(cards);
        rows.forEach((row, lane) => {
          const j = ferry(lane), r = row[pass - 1], n = r ? Math.min(r.compares, check || r.compares) : 0;
          const expected = r?.checks[n]?.before ?? r?.cards ?? cards;
          const crates = cargo(marks, phone, lane, 1).sort((a,b) => a.x - b.x);
          expect(crates.map(x => x.id)).toEqual(expected);
          expect(crates.every(c => !c.hidden)).toBe(true);
          expect(marks[j].v).toBe(total(row));
          expect(marks[j + 1].v).toBe(total(row.slice(0, Math.max(0, pass - 1))) + n);
          expect(crates.filter(c => c.side).map(c => c.id).sort()).toEqual(r?.checks[n - 1]?.pair.toSorted() ?? []);
          if (pass === 7 && !check) expect(marks[j + 2].v).toBe(8);
        });
      }
    }
  }
});

it("tips pairs, lifts a real load, settles, and matches reduced motion even if interrupted", () => {
  for (const phone of [true, false]) for (const deck of decks) {
    const cards = [...deck].map(Number), world = harbour();
    const start = machine(cards, 0, 0, 0, phone, false, 1), end = machine(cards, 7, 0, 1, phone, false, 1);
    world.frame(start, .016);
    let ink = world.frame(end, .016);
    expect(ink[3]).toBe(1);
    const charges = [0, 0, 0];
    let lifted = false, tipped = false;
    for (let t = 0; t < 550 && ink[3]; t++) {
      const m = marksOf(ink);
      for (const lane of [0, 1, 2]) {
        const j = ferry(lane), used = m[j + 1].v;
        if (used !== charges[lane]) expect(used).toBe(++charges[lane]);
        const crates = cargo(m, phone, lane, 1);
        if (crates.some(c => c.lift > .9)) lifted = true;
        if (crates.some(c => c.turn > .1) && crates.some(c => c.turn < -.1)) tipped = true;
      }
      ink = world.frame(end, .016);
    }
    expect(ink[3]).toBe(0);
    expect(charges).toEqual(sorts(cards).map(total));
    expect(lifted).toBe(deck !== "12345678");
    expect(tipped).toBe(true);
    const landed = marksOf(ink);
    world.frame(start, .016);
    world.frame(end, .04);
    const still = world.frame(end, 0);
    expect(still[3]).toBe(0);
    expect(marksOf(still)).toEqual(landed);
  }
});

it("keeps the third run blind and stops Bubble after a clean pass", () => {
  const cards = moveCard(ordered, 0, 7), world = harbour();
  const hidden = marksOf(world.frame(machine(cards, 0, 0, 0, false, false, 1, true), 0));
  expect([0, 1, 2].map(i => hidden[ferry(i)].v)).toEqual([0, 0, 0]);
  const m = marksOf(world.frame(machine(ordered, 1, 0, 0, false, false, 1), 0));
  expect(m[ferry(2) + 2].v).toBe(8);
  const [insert, , bubble] = sorts(ordered);
  expect(insert[6].checks[0].pair).toEqual([7, 8]);
  expect(bubble[1].checks).toEqual([]);
});

it("every job starts unsolved and has a legal one-card solution", () => {
  for (let replay = 0; replay < 12; replay++) for (let round = 0; round < 3; round++) {
    const { start, won, card } = job(replay, round);
    expect(won(start, round === 2 ? 0 : 7)).toBe(false);
    expect(ordered.some(k => won(moveCard(start, round ? 0 : start.indexOf(card), k - 1), 7))).toBe(true);
    if (round === 2) expect(won(start, 7)).toBe(false);
  }
});

it("keeps a ten-minute sea bounded at the viewer's longest frame without waking the lesson", () => {
  const world = harbour(), cards = [...decks[0]].map(Number);
  const input = machine(cards, 3, 0, 0, false, false, 1);
  const fixed = world.frame(input, 0).slice();
  const air = 12 + 160 * 70;
  const peak = new Float64Array(256);
  let highest = 0, awake = false;
  const samples: number[] = [];
  for (let i = 0; i < 12000; i++) {
    const start = performance.now();
    const frame = world.frame(input, .05);
    samples.push(performance.now() - start);
    if (frame[3]) awake = true;
    for (let j = 12; j < air; j++) highest = Math.max(highest, Math.abs(frame[j]));
    for (let j = 0; j < peak.length; j++) peak[j] = Math.max(peak[j], Math.abs(frame[air+j]));
    if (i % 1200 === 0) expect(marksOf(frame)).toEqual(marksOf(fixed));
  }
  expect(awake).toBe(false);
  expect(highest).toBeGreaterThan(1);
  expect(highest).toBeLessThan(2.21);
  expect(peak[0]).toBeCloseTo(600);
  expect(Math.max(...peak.slice(1))).toBeLessThan(90);
  expect(peak[1]).toBeGreaterThan(.1);
  for (const a of [12, 60, 108]) {
    expect(peak[a]).toBeGreaterThan(1);
    expect(peak[a]).toBeLessThan(9);
    expect(peak[a+2]).toBeGreaterThan(.002);
    expect(peak[a+2]).toBeLessThan(.02);
    expect(peak[a+22]).toBeGreaterThan(.05);
  }
  for (const centre of [194,216,238]) {
    expect(peak[centre]).toBeGreaterThan(6);
    expect(peak[centre]).toBeLessThan(20);
  }
  expect(world.frame(input, 0)).toEqual(fixed);
  expect(samples.sort((a,b) => a-b)[11400]).toBeLessThan(2);
}, 30000);

it("hauls with the hook, cheers independently and stands down after the final pass", () => {
  const world = harbour(), cards = moveCard(ordered, 0, 4);
  const full = machine(cards, 7, 0, 1, false, false, 1);
  world.frame(machine(cards, 0, 0, 0, false, false, 1), 0);
  const crew = 12 + 11200 + 12 + 40;
  let hauled = false, braced = false, first = false;
  for (let i = 0; i < 600; i++) {
    const frame = world.frame(full, .016);
    if (frame[crew+1] > .2) hauled = true;
    if (frame[crew+1] < -.05) braced = true;
    if (frame[crew] === 2 && frame[crew+48] === 1 && frame[crew+96] === 1) first = true;
  }
  expect([hauled, braced, first]).toEqual([true, true, true]);
  const rest = world.frame(full, .016);
  expect([0,48,96].map(i => rest[crew+i])).toEqual([0,0,0]);
  expect(rest[3]).toBe(0);
});