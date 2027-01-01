import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { plaque } from "./draw";
import { parcels, shelfFor } from "./model";
import { digits, order, search, teeth, wheelInput } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/hash-tables.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [false, true]) {
  for (const [code, times] of [[5410, 1], [5410, 2], [1900, 1], [5000, 2], [9999, 10], [0, 1], [19, 7], [5, 1], [9721, 10]]) {
    it(`sorts the whole stock and reads ${digits(code)} at ×${times}, phone ${phone}`, () => {
      const { row, shelf, all, sums, read } = search(digits(code), times);
      const marks = marksOf(world().frame([...wheelInput(phone, code, times, read, false, -1, 0), ...view], 0));
      sums.forEach((sum, j) => expect(marks[1 + j * 2].v).toBe(sum));
      const hub = marks[9], stop = marks[10 + shelf];
      expect(stop.x).toBeCloseTo(hub.x);
      expect(stop.y).toBeGreaterThan(hub.y);
      expect(marks[32].v).toBe(read ? +row[read - 1] : -1);
      parcels.forEach((p, i) => {
        const j = shelfFor(p, times), order = all[j].indexOf(p);
        const box = marks[20 + i];
        expect(box.v).toBe(j * 10 + order);
        expect(box.x).toBeCloseTo(marks[10 + j].x);
        expect(box.y).toBeLessThan(marks[10 + j].y);
        expect(box.y).toBeGreaterThan(phone ? 19 : 30);
        expect(box.x).toBeGreaterThan(phone ? 30 : 40);
        expect(box.x).toBeLessThan(phone ? 330 : 960);
      });
    });
  }
}
it("turns through every total and reads the stack in arrival order", () => {
  const w = world(), path = new Set<number>(), seen = new Set<number>();
  const frame = (run: number) => w.frame([...wheelInput(false, 5410, 1, 8, false, -1, run), ...view], .016);
  frame(0);
  for (let i = 0; i < 340; i++) {
    const marks = marksOf(frame(1));
    path.add(marks[9].v);
    if (marks[32].v >= 0) seen.add(marks[32].v);
  }
  expect([...path]).toEqual([1, 2, 3, 4]);
  expect([...seen]).toEqual(parcels.slice(0, 8).map(Number));
  expect(frame(1)[3]).toBe(0);
});
for (const phone of [false, true]) {
  const values = (code: number, times: number, serial = 0, aim = -1) =>
    wheelInput(phone, code, times, search(digits(code), times).read, false, aim, serial);

  it(`lands in model order after a throw, including a reversal, phone ${phone}`, () => {
    const w = world();
    w.frame(values(5410, 1), 0);
    for (const [code, times] of [[5410, 2], [19, 10], [1900, 1], [9999, 9], [5000, 2]]) {
      const input = values(code, times);
      const expected = marksOf(world().frame(input, 0));
      const mid = marksOf(w.frame(input, .24));
      expect(mid[34].y).toBeGreaterThan(.9);
      expect(mid[32].v).toBe(-1);
      for (let j = 0; j < 140; j++) w.frame(input, .016);
      const final = w.frame(input, .016);
      expect(final[3]).toBe(0);
      expect(marksOf(final).slice(0, 51)).toEqual(expected.slice(0, 51));
    }
  });
  it(`snaps mid-flight to the same result at dt zero, phone ${phone}`, () => {
    const w = world();
    w.frame(values(5410, 1), .016);
    for (const t of [2, 7, 8, 3, 1]) w.frame(values(19, t), .048);
    const input = values(5410, 2, 1);
    const end = w.frame(input, 0);
    expect(end[3]).toBe(0);
    expect(marksOf(end)).toEqual(marksOf(world().frame(input, 0)));
  });
  it(`keeps every manual bay selectable without reading ahead, phone ${phone}`, () => {
    const w = world();
    for (let t = 1; t <= 10; t++) for (let i = 0; i < 10; i++) {
      const m = marksOf(w.frame(values(5410, t, 0, i), 0));
      expect(m[10 + i].x).toBeCloseTo(m[9].x);
      expect(m[10 + i].y).toBeCloseTo(m[33].y);
      expect(m[32].v).toBe(-1);
      expect(m[48].v).toBe(i);
      const bays = m.slice(10, 20).map((p, j) => ({ ...p, x: plaque(m, j, phone) }));
      for (const p of bays) for (const q of bays) if (p !== q)
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(phone ? 54 : 64);
    }
  });
  it(`carries the digit before turning, overshoots, then reads, phone ${phone}`, () => {
    const w = world(), input = values(5410, 1, 1);
    w.frame(values(5410, 1), 0);
    let passed = false, carried = false, opposite = false;
    for (let i = 0; i < 340; i++) {
      const m = marksOf(w.frame(input, .016));
      if (m[47].v > 0 && m[47].v < 1) {
        expect(m[8].v).toBe(1);
        expect(m[10].x).toBeCloseTo(m[9].x);
        carried = true;
      }
      if (m[10].v < .1) opposite = true;
      if (opposite && m[10].x < m[9].x - .1) passed = true;
      if (m[33].v) expect(m[48].v).toBe(0);
    }
    expect(carried && passed).toBe(true);
    expect(w.frame(input, .016)[3]).toBe(0);
  });
}
it("each order starts unsolved and has a reachable answer", () => {
  for (let replay = 0; replay < 4; replay++) for (const i of [0, 1, 2]) {
    const { start, done } = order(i, replay);
    const code = digits(start.code);
    expect(done(code, start.times, null)).toBe(false);
    if (i === 2) expect(done(code, start.times, 0)).toBe(false);
    const solved = Array.from({ length: 10 }, (_, j) => done(i === 1 ? code.slice(0, 3) + j : code, i === 0 ? j + 1 : start.times, i === 2 ? j : null));
    expect(solved).toContain(true);
  }
});

it("transmits a fractional drag and seats the crank at the next tooth across the seam", () => {
  expect(teeth(Math.PI * .9, -Math.PI * .9)).toBeCloseTo(1);
  expect(teeth(-Math.PI * .9, Math.PI * .9)).toBeCloseTo(-1);
  const w = world(), input = (grip: number) => wheelInput(false, 5410, 2, 1, false, -1, 0, grip);
  w.frame(input(0), 0);
  expect(marksOf(w.frame(input(1.62), .016))[0].v).toBeCloseTo(1.62);
  for (let i = 0; i < 60; i++) w.frame(input(0), 1 / 60);
  expect(marksOf(w.frame(input(0), .016))[0].v).toBe(2);
});

it("rests the owl beside each label and wakes the cat only on the turn", () => {
  const w = world(), input = wheelInput(false, 5410, 1, 8, false, -1, 1);
  w.frame(wheelInput(false, 5410, 1, 8, false, -1, 0), 0);
  const pauses = Array(8).fill(0), poses = new Set<number>();
  let swept = false;
  for (let j = 0; j < 360; j++) {
    const m = marksOf(w.frame(input, 1 / 60)), i = m[33].v - 1;
    poses.add(m[51].v);
    if (i >= 0 && Math.abs(m[32].y - m[20 + i].y) < .1) pauses[i]++;
    if (m.slice(80).some((p, index) => !(index % 2) && p.v === 3)) swept = true;
    expect(m[10].x).toBeCloseTo(m[9].x - 252 * Math.sin(m[50].v), 2);
  }
  expect(Math.min(...pauses)).toBeGreaterThan(7);
  expect([...poses]).toEqual([0, 1, 2, 3]);
  expect(swept).toBe(true);
  expect(marksOf(w.frame(input, 1 / 60))[51].v).toBe(0);
  expect(marksOf(w.frame(input, 1 / 60)).slice(0, 51)).toEqual(marksOf(world().frame(input, 0)).slice(0, 51));
});

for (const phone of [false, true]) {
  it(`keeps the yard bounded for ten minutes at rest, phone ${phone}`, () => {
    const w = world(), input = wheelInput(phone, 5410, 1, 8, false, -1, 0);
    const still = marksOf(w.frame(input, 0));
    let peak = 0, awake = 0, swing = 0, bend = 0;
    const floors = new Set<number>();
    for (let j = 0; j < 36000; j++) {
      const ink = w.frame(input, 1 / 60);
      awake += ink[3];
      for (let k = 12; k < ink.length; k++) peak = Math.max(peak, Math.abs(ink[k]));
      if (j % 90 === 0) {
        const m = marksOf(ink);
        bend = Math.max(bend, Math.abs(m[52].v - m[58].v));
        swing = Math.max(swing, Math.abs(m[58].v));
        for (let l = 80; l < m.length; l += 2) if (!m[l].x) floors.add(m[l].v);
      }
    }
    expect(peak).toBeLessThan(10000);
    expect(awake).toBe(0);
    expect(bend).toBeGreaterThan(.01);
    expect(swing).toBeGreaterThan(.05);
    expect(floors).toEqual(new Set([0, 1, 2]));
    const live = marksOf(w.frame(input, 1 / 60));
    expect(live.slice(0, 51)).toEqual(still.slice(0, 51));
    expect(live.slice(51)).not.toEqual(still.slice(51));
    expect(marksOf(w.frame(input, 0))).toEqual(still);
    expect(marksOf(w.frame(input, 0))).toEqual(still);
  });
}
