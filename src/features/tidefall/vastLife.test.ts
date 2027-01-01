import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cast } from "@/viz/kit/paint/atlas";
import { life, type Mark } from "./vastLife";

const everywhere = () => false;
const meadow = () => 0;
const road = (_x: number, y: number) => Math.floor(y / 60) % 16 === 7 ? 11 : 0;
const workers = (marks: Mark[]) => marks.filter(({ cell }) => cast.indexOf(cell) >= 17 && cast.indexOf(cell) <= 22);
const birds = (marks: Mark[]) => marks.filter(({ cell }) => cast.indexOf(cell) >= 11 && cast.indexOf(cell) <= 14);
const player = { x: 4900, y: 4360, w: 86, h: 82 };
const view = { ...player, y: player.y - 36 };
const overlap = (a: typeof view, b: typeof view) =>
  Math.abs(a.x - b.x) < (Math.abs(a.w) + Math.abs(b.w)) / 2
  && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

async function world() {
  const bytes = readFileSync("public/tidefall/vast/life.wasm");
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(new Uint8Array(bytes))));
  return life(new AbortController().signal);
}

afterEach(() => vi.unstubAllGlobals());

describe("Tidefall valley wildlife", () => {
  it("limits life to the active chunks and holds reduced-motion poses", async () => {
    const frame = await world();
    const here = frame(player.x, player.y, 0, 0, false, true, 0, road, everywhere);
    expect(here.marks.length).toBeGreaterThan(18);
    expect(here.marks.length).toBeLessThanOrEqual(72);
    expect(birds(here.marks).length).toBeGreaterThan(0);
    expect(workers(here.marks).length).toBeGreaterThan(0);
    expect(frame(player.x, player.y, 0, 0, false, true, 1, road, everywhere)).toEqual(here);
    for (const mark of here.marks) {
      expect(Math.abs(mark.x - player.x)).toBeLessThan(1920);
      expect(Math.abs(mark.y - player.y)).toBeLessThan(2040);
    }
    const there = frame(22000, 15000, 0, 0, false, true, 1, road, everywhere);
    expect(there.marks.every(mark => Math.abs(mark.x - 22000) < 1920)).toBe(true);
    expect(frame(player.x, player.y, 0, 0, false, true, 0, road, everywhere)).toEqual(here);
  });

  it("moves people along roads, and keeps painted animals apart", async () => {
    const frame = await world();
    const first = frame(player.x, player.y, 0, 0, false, false, 0, road, everywhere);
    const animals = (marks: Mark[]) => marks.filter(mark => [61, 67].includes(Math.abs(mark.w)));
    let last = first;
    for (let step = 0; step < 240; step++) {
      last = frame(player.x + Math.min(160, step) * 1.3, player.y, 1, 0, false, false, 1 / 60, road, everywhere);
      const herd = animals(last.marks);
      for (const [i, mark] of herd.entries()) expect(herd.slice(i + 1).some(other => overlap(mark, other))).toBe(false);
      for (const mark of workers(last.marks)) {
        // Whoever steps aside may use the grass next to the road, and no more than that.
        const foot = mark.y + mark.h / 2;
        expect([-60, 0, 60].some(d => road(mark.x, foot + d) === 11)).toBe(true);
      }
    }
    expect(last.folk.filter(p => p.gone > 85).length).toBeGreaterThan(first.folk.length * .8);
    const animal = animals(last.marks)[0], footY = animal.y + animal.h / 2;
    expect(frame.blocked(animal.x, footY)).toBe(true);
    expect(frame.blocked(5, 5)).toBe(false);
  });

  const yard = (x: number, y: number) => x > 4500 && x < 5300 && y > 4000 && y < 4700 ? 11 : 7;
  it.each([["a wide yard", yard], ["one road", road]])("nobody gets stuck on anybody else in %s", async (_, land) => {
    const frame = await world();
    frame(200, 200, 0, 0, false, true, 0, land, everywhere);
    let close = 0, pairs = 0, idle = 0, steps = 0;
    for (let step = 0; step < 3600; step++) {
      const { folk } = frame(player.x, player.y, 0, 0, true, false, 1 / 60, land, everywhere);
      for (const [i, p] of folk.entries()) {
        steps++;
        if (!p.moving) idle++;
        for (const q of folk.slice(i + 1)) { pairs++; if (Math.hypot(p.x - q.x, (p.y - q.y) * 1.35) < 34) close++; }
      }
    }
    expect(pairs).toBeGreaterThan(0);
    expect(close / pairs).toBeLessThan(.01);
    expect(idle / steps).toBeLessThan(.08);
  });

  it("people make way for a walker who stands still or walks at them", async () => {
    const frame = await world();
    for (let step = 0; step < 1800; step++) {
      const { folk } = frame(player.x, player.y, 0, 0, false, false, 1 / 60, yard, everywhere);
      for (const p of folk) expect(Math.hypot(p.x - player.x, (p.y - player.y) * 1.35)).toBeGreaterThan(40);
    }
    // Walk straight through the whole yard: whoever is in the way ends up beside the walker.
    let under = 0;
    for (let step = 0; step < 300; step++) {
      const x = player.x - 380 + step * 155 / 60;
      const { folk } = frame(x, player.y, 1, 0, false, false, 1 / 60, yard, everywhere);
      if (folk.some(p => Math.hypot(p.x - x, (p.y - player.y) * 1.35) < 26)) under++;
    }
    expect(under).toBeLessThan(12);
  });

  it("nobody appears next to a walker who has just arrived", async () => {
    for (let i = 0; i < 12; i++) {
      const frame = await world(), x = 4600 + i * 50;
      for (const p of frame(x, 4350, 0, 0, false, true, 0, yard, everywhere).folk)
        expect(Math.hypot(p.x - x, p.y - 4350)).toBeGreaterThan(200);
    }
  });

  it("stays on a curved road and walks across its deck", async () => {
    const frame = await world();
    const winding = (x: number, y: number) => {
      if (Math.abs(y - (4110 + 53 * Math.sin(x / 78))) >= 27) return 7;
      return Math.floor(x / 96) % 3 === 1 ? 12 : 11;
    };
    const update = (dt: number) => workers(frame(player.x, player.y, 0, 0, false, false, dt, winding, everywhere).marks);
    const first = update(0);
    expect(first.length).toBeGreaterThan(0);
    const crossed = new Set<number>();
    let later = first;
    for (let step = 0; step < 360; step++) {
      later = update(1 / 60);
      expect(later).toHaveLength(first.length);
      for (const [i, mark] of later.entries()) {
        const surface = winding(mark.x, mark.y + mark.h / 2);
        expect(surface).toBeGreaterThanOrEqual(7);
        if (surface === 12 && winding(first[i].x, first[i].y + first[i].h / 2) === 11) crossed.add(i);
      }
    }
    expect(crossed.size).toBeGreaterThan(0);
    expect(later.some((mark, i) => Math.hypot(mark.x - first[i].x, mark.y - first[i].y) > 120)).toBe(true);
  });

  it("gathers wildlife into families and flocks with open land between them", async () => {
    const frame = await world();
    const nearby = frame(player.x, player.y, 0, 0, false, true, 0, meadow, everywhere).marks;
    const family = nearby.filter(mark => [61, 67].includes(Math.abs(mark.w)));
    expect(family.some((a, i) => family.slice(i + 1).some(b => Math.hypot(a.x - b.x, a.y - b.y) < 165))).toBe(true);
    const flock = birds(nearby);
    expect(flock.some((a, i) => flock.slice(i + 1).some(b => Math.hypot(a.x - b.x, a.y - b.y) < 150))).toBe(true);

    const rocky = () => 7;
    const populations = Array.from({ length: 16 }, (_, i) =>
      frame(1440 + 2880 * (i % 4), 1440 + 2880 * Math.floor(i / 4), 0, 0, false, true, 0, rocky, everywhere).marks,
    );
    expect(populations.some(marks => marks.length === 0)).toBe(true);
    expect(populations.some(marks => marks.length >= 2)).toBe(true);
  });

});
