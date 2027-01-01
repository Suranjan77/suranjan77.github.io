import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { corner, doors, lay } from "./wholeLay";
import type { Line } from "./vastRoutes";
import type { Site } from "./vastLand";

const read = (name: string) => readFileSync("public/tidefall/vast/" + name);
const lines = (name: string) => JSON.parse(gunzipSync(read(name + ".gz")).toString()) as Line[];
const [X, Y] = corner;
const before = { sites: JSON.parse(read("places.json").toString()) as Site[], roads: lines("roads"), rivers: lines("rivers") };
const sites = structuredClone(before.sites);
const { roads, rivers } = lay(sites, before.roads, before.rivers);
const inside = ([x, y]: number[], margin: number) => x > X + margin && x < X + 3600 - margin && y > Y + margin && y < Y + 2250 - margin;

test("no surveyed road or river is drawn across the painting", () => {
  for (const line of [...roads, ...rivers]) for (const p of line) expect(inside(p, 190)).toBe(false);
});

test("the new courses are unbroken, and keep the fields the survey has", () => {
  for (const [list, old] of [[roads, before.roads], [rivers, before.rivers]]) for (const line of list) {
    expect(line.length).toBeGreaterThan(1);
    line.forEach((p, i) => {
      expect(p.slice(0, old === before.roads ? 3 : 4).every(Number.isFinite)).toBe(true);
      if (i) expect(Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])).toBeLessThan(40);
      if (i && old === before.rivers) expect(p[3]).toBeLessThanOrEqual(line[i - 1][3] + 1e-9);
    });
  }
});

test("seven lessons live in the painting, each on ground that can be walked from the gate", async () => {
  const sharp = (await import("sharp")).default;
  const { data, info } = await sharp("public/tidefall/whole/greattree-walk.png").toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const cell = (x: number, y: number) => Math.floor(x / 6) + info.width * Math.floor(y / 6), open = (i: number) => (data[i * info.channels] & 1) === 1;
  const reached = new Set([cell(326, 2130)]);
  for (const i of reached) for (const n of [i - 1, i + 1, i - info.width, i + info.width])
    if (n >= 0 && n < info.width * info.height && open(n)) reached.add(n);
  expect(Object.keys(doors)).toHaveLength(7);
  for (const [slug, [x, y]] of Object.entries(doors)) {
    expect(sites.find(s => s.slug === slug)).toMatchObject({ x: X + x, y: Y + y });
    expect(reached.has(cell(x, y)), slug).toBe(true);
  }
  // The way out to the south, and the market gate in the west.
  for (const [x, y] of [[2300, 2130], [150, 1166]]) expect(reached.has(cell(x, y)), `${x},${y}`).toBe(true);
});
