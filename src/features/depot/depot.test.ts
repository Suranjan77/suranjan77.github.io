import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { longShelves, orderAt, rowFloor, shelfFloor } from "./floor";
import { verdict } from "./report";
import { DAY, helped, NEVER, stepsEach, waiting, worldOf, type World } from "./world";

let world: World;
beforeAll(async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync("public/depot/depot.wasm"));
  world = worldOf(instance.exports as Parameters<typeof worldOf>[0]);
});

describe("a day in the depot", () => {
  it("gives both depots the same parcels and the same visitors", () => {
    const a = world.day("collections", 1000, "row"), b = world.day("collections", 1000, "ten");
    expect(a.numbers).toEqual(b.numbers);
    expect(a.visits.map((v) => [v.kind, v.arrives, v.first])).toEqual(b.visits.map((v) => [v.kind, v.arrives, v.first]));
  });
  it("agrees with the plain rule: the clerk's looks end at the parcel asked for", () => {
    for (const method of ["row", "order", "ten", "thousand"] as const) {
      const day = world.day("collections", 1000, method);
      for (const v of day.visits) if (v.ends !== NEVER) expect(day.looks[v.ends - 1]).toBe(v.first + 1);
    }
  });
  it("counts a row's looks as a loop over the parcels still there would", () => {
    const day = world.day("collections", 100, "row"), row = Array.from({ length: 100 }, (_, i) => i);
    for (const v of day.visits) {
      if (v.kind === "deliver") { row.push(v.first); continue; }
      const i = row.indexOf(v.first);
      expect(v.ends - v.starts).toBe(i + 1);
      row.splice(i, 1);
    }
  });
  it("has no single best way", () => {
    const people = (m: "order" | "thousand") => helped(world.day("collections", 10_000, m), DAY);
    const couriers = (m: "order" | "thousand") => helped(world.day("couriers", 10_000, m), DAY);
    expect(people("thousand")).toBe(72);
    expect(people("order")).toBeLessThan(10);
    expect(couriers("order")).toBe(40);
    expect(couriers("thousand")).toBeLessThan(10);
  });
  it("stores by a learner's rule, and a crowded shelf costs time", () => {
    const n = world.numbers(1012);
    const spread = world.day("collections", 1000, "rule", Array.from(n, (x) => x % 1000));
    const crowded = world.day("collections", 1000, "rule", Array.from(n, () => 7));
    expect(helped(spread, DAY)).toBe(72);
    expect(stepsEach(crowded, "collect")!).toBeGreaterThan(100);
    expect(crowded.shelves).toBe(8);
  });
  it("never loses anybody", () => {
    const day = world.day("collections", 10_000, "ten");
    for (const t of [0, 3000, DAY]) {
      const here = day.visits.filter((v) => v.arrives <= t).length;
      const being = day.visits.filter((v) => v.starts <= t && v.ends > t).length;
      expect(waiting(day, t).length + being + helped(day, t)).toBe(here);
    }
    expect(verdict(day)).toContain("left with nothing done");
  });
});

describe("the floor", () => {
  const spots = (at: Float32Array) => new Set(Array.from({ length: at.length / 3 }, (_, i) => at.slice(i * 3, i * 3 + 3).join()));
  it("gives each parcel a place of its own, inside the floor", () => {
    const n = world.numbers(1000);
    for (const floor of [rowFloor(Array.from(n.keys())), shelfFloor(Array.from(n, (x) => x % 10), 10), shelfFloor(Array.from(n, () => 3), 1000), longShelves(Array.from(n, (x) => x % 10), 10)]) {
      expect(spots(floor.at).size).toBe(1000);
      for (let i = 0; i < 1000; i++) {
        expect(floor.at[i * 3]).toBeLessThan(floor.width);
        expect(floor.at[i * 3 + 2]).toBeLessThan(floor.depth);
      }
    }
  });
  it("keeps number order after new parcels arrive", () => {
    const day = world.day("collections", 100, "order"), order = orderAt(day, DAY);
    expect(order).toHaveLength(112);
    for (let i = 1; i < order.length; i++) expect(day.numbers[order[i]]).toBeGreaterThan(day.numbers[order[i - 1]]);
  });
});
