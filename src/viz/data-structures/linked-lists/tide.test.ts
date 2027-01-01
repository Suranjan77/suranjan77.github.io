import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { offers, redo, type, undo, type History } from "./model";
import { cells, input, voyage } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/linked-lists.wasm"));
const full = { line: [1, 2, 3, 1, 2], at: 5, dropped: [] };
const machine = () => run(new WebAssembly.Instance(built).exports as unknown as Exports, cells);
const view = [0, 0, 1000, 500];
const values = (phone: boolean, h: History) => [...input(phone, h, false), ...view];

for (const phone of [false, true]) {
  it(`lands on the same links with motion and without it, phone ${phone}`, () => {
    const world = machine(), still = machine();
    for (const at of [0, 1, 2, 3, 4]) {
      const start = { ...full, at };
      const edited = type(start, offers(start)[0]);
      for (const h of [full, start, edited, undo(edited), redo(undo(edited)), { line: [], at: 0, dropped: [] }]) {
        const a = values(phone, h);
        const instant = still.frame(a, 0);
        expect(instant[3]).toBe(0);
        const m = marksOf(instant);
        expect(m[0].v).toBe(h.at);
        expect(m[0].x - m[1 + h.at].x).toBeCloseTo(phone ? -86 : 27, 3);
        expect(m[0].y - m[1 + h.at].y).toBeCloseTo(phone ? 1 : 67, 3);
        expect(m.slice(12, 15).map(p => p.v).filter(Boolean)).toEqual(offers(h));
        for (let i = 1; i <= 10; i++) {
          const v = i <= 5 ? h.line[i - 1] : h.dropped[i - 6];
          expect(m[i + 1].v).toBe(v ?? 0);
          if (v) expect(m[15 + i].y).toBe(+(i <= h.at));
          const head = 26 + 6 * (i - 1);
          const tied = v && (i <= 5 || h.dropped[i - 7]);
          expect(m[head].v).toBe(tied ? i - 1 : -1);
          if (tied) expect(m[head + 3].y).toBeGreaterThan(m[head + 1].y);
        }
        let ink = world.frame(a, .016);
        for (let i = 0; i < 175 && ink[3]; i++) ink = world.frame(a, .016);
        expect(ink[3]).toBe(0);
        expect(marksOf(ink)).toEqual(m);
      }
    }
  });

  it(`casts off just once and tows the cut suffix together, phone ${phone}`, () => {
    const world = machine(), h = { ...full, at: 2 };
    const before = marksOf(world.frame(values(phone, h), 0));
    const a = values(phone, type(h, 2));
    const launch = marksOf(world.frame(a, .02));
    expect(launch[4]).toEqual(before[13]);
    expect(launch[9]).toEqual(before[4]);
    for (let j = 0; j < 20; j++) world.frame(a, .02);
    const mid = marksOf(world.frame(a, .02));
    expect(mid[38].y).toBeGreaterThan(0);
    expect(mid[38].y).toBeLessThan(1);
    expect(mid[68].v).toBe(-1);
    expect(mid[74].v).toBe(8);
    expect(mid[80].v).toBe(9);
    expect(mid[23].v).toBeGreaterThan(mid[25].v);
    expect(mid[41].y).toBeLessThan(before[41].y);
    const end = marksOf(world.frame(a, 0));
    expect(end[38].v).toBe(2);
    expect(end[38].y).toBe(1);
    expect(Math.hypot(end[4].x - end[9].x, end[4].y - end[9].y)).toBeGreaterThan(100);
  });
}

it("requires a move and has a reachable answer on each replay", () => {
  for (let replay = 0; replay < 6; replay++) for (let round = 0; round < 3; round++) {
    const { start, won } = voyage(replay, round);
    expect(won(start)).toBe(false);
    let h: History = start;
    for (let i = 0; i <= start.line.length; i++) {
      if (won(h) || offers(h).some(c => won(type(h, c)))) break;
      h = (round === 1 ? redo : undo)(h);
    }
    expect(won(h) || offers(h).some(c => won(type(h, c)))).toBe(true);
  }
});

const head = 12, life = head + 160 * 70;

it("keeps the river bounded for ten minutes without waking a settled lesson", () => {
  const world = machine(), a = values(false, full);
  const resting = marksOf(world.frame(a, 0));
  let peak = 0, change = 0, last = 0;
  // Use the longest step accepted by Painted, and check every cell every frame.
  for (let i = 0; i < 12000; i++) {
    const ink = world.frame(a, .05);
    if (ink[3]) throw new Error(`Ambient motion woke the game at frame ${i}`);
    for (let p = head; p < life; p++) peak = Math.max(peak, Math.abs(ink[p]));
    change += Math.abs(ink[life] - last);
    last = ink[life];
    if (i % 1200 === 0) expect(marksOf(ink)).toEqual(resting);
  }
  expect(peak).toBeLessThan(12);
  expect(change).toBeGreaterThan(50);
}, 15000);

for (const phone of [false, true]) {
  it(`rows, leaves a wake, and clears the sheet immediately at dt zero, phone ${phone}`, () => {
    const world = machine(), a = values(phone, undo(full));
    world.frame(values(phone, full), .016);
    let ink = world.frame(a, .016);
    for (let i = 0; i < 9; i++) ink = world.frame(a, .016);
    expect(Math.abs(ink[life + 30])).toBeGreaterThan(.5);
    expect(ink[life + 72]).toBeGreaterThan(0);
    for (let i = 0; i < 90; i++) ink = world.frame(a, .016);
    expect(ink[3]).toBe(0);
    expect(ink[life + 30]).toBe(0);
    const cut = values(phone, type(undo(full), 3));
    for (let i = 0; i < 18; i++) ink = world.frame(cut, .016);
    expect(ink[life + 34]).toBeLessThan(.4);
    expect(ink[life + 37]).toBeLessThan(.15);
    const still = world.frame(cut, 0);
    expect(still.subarray(head, life + 128).every(n => n === 0)).toBe(true);
    expect(still).toEqual(machine().frame(cut, 0));
  });
}
