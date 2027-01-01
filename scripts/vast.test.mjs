import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { places as inventory } from "./places.mjs";
import { cell, height, steps, width } from "./vast.mjs";

const folder = new URL("../public/tidefall/vast/", import.meta.url);
const [image, current, catalogue] = await Promise.all(
  ["land.png", "flow.gz", "places.json"].map(name => readFile(new URL(name, folder))),
);
const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
const flow = gunzipSync(current);
const places = JSON.parse(catalogue);
const elevation = i => data[3 * i];
const material = i => data[3 * i + 2] % 16;
const region = i => data[3 * i + 2] >> 4;
const water = i => material(i) === 4 || material(i) === 5;
const road = i => material(i) === 11 || material(i) === 12;
const index = (x, y) => Math.floor(y / cell) * width + Math.floor(x / cell);

function neighbour(i, direction) {
  const [dx, dy] = steps[direction];
  const x = i % width + dx, y = Math.floor(i / width) + dy;
  return x >= 0 && x < width && y >= 0 && y < height ? y * width + x : -1;
}

function connected(start, keep) {
  const visited = new Set([start]);
  for (const i of visited) {
    for (let d = 0; d < 8; d++) {
      const next = neighbour(i, d);
      if (next >= 0 && keep(next)) visited.add(next);
    }
  }
  return visited;
}

test("the compact assets carry opaque, lossless texture data", () => {
  assert.deepEqual([info.width, info.height, info.channels], [800, 500, 3]);
  assert.equal(flow.length, 800 * 500);
  assert.ok(image.length + current.length + catalogue.length < 600000);
  const countryArea = [0, 0, 0, 0, 0];
  const materials = new Set();
  for (let i = 0; i < width * height; i++) {
    assert.ok(flow[i] <= 8);
    assert.ok(region(i) < 5);
    materials.add(material(i));
    countryArea[region(i)]++;
  }
  assert.deepEqual([...materials].sort((a, b) => a - b), Array.from({ length: 13 }, (_, i) => i));
  assert.equal(countryArea[3], Math.max(...countryArea));
});

test("every mapped river descends and reaches standing water", () => {
  const drains = new Set();
  let sources = 0;
  for (let i = 0; i < flow.length; i++) {
    if (!flow[i] || drains.has(i)) continue;
    sources++;
    const reach = new Set();
    let cursor = i;
    while (flow[cursor] && !drains.has(cursor)) {
      assert.ok(!reach.has(cursor), `River loops at ${cursor}`);
      reach.add(cursor);
      const next = neighbour(cursor, flow[cursor] - 1);
      assert.ok(next >= 0 && elevation(next) <= elevation(cursor), `Uphill river at ${cursor}`);
      cursor = next;
    }
    assert.ok(drains.has(cursor) || water(cursor) || material(cursor) === 12, `Dry river outlet at ${cursor}`);
    for (const i of reach) drains.add(i);
  }
  assert.ok(sources > 20);
  assert.ok(drains.size > 800);
});

test("the southeast lake is separated from the ocean by dry land", () => {
  const center = index(34800, 20280);
  assert.ok(water(center));
  const lake = connected(center, i => water(i) || material(i) === 12);
  assert.ok(lake.size > 40000 && !lake.has(0));
  assert.equal(region(center), 3);
});

test("the interconnected roads reach all 61 lessons with dry landmark clearings", () => {
  assert.equal(places.length, 61);
  assert.deepEqual(places.map(p => [p.slug, p.country]), inventory.map(p => [p.slug, p.region]));
  const network = connected(index(places[0].x, places[0].y), road);
  for (const [i, { x, y, slug, country }] of places.entries()) {
    const pad = index(x, y);
    assert.ok(road(pad) && network.has(pad), `No road access to ${slug}`);
    assert.equal(region(pad), country, `Wrong country at ${slug}`);
    const landmark = index(x, y - 200);
    assert.ok(!water(landmark) && !road(landmark), `No dry clearing at ${slug}`);
    for (const other of places.slice(i + 1)) {
      assert.ok(Math.hypot(other.x - x, other.y - y) >= 900, `${slug} and ${other.slug} are too close`);
    }
  }
  const door = places.find(p => p.slug === "self-attention");
  assert.deepEqual([door.x, door.y], [30049, 19722]);
  assert.ok(!water(index(29931, 19805)));
  assert.ok(water(index(32000, 19805)));
  assert.ok(!water(index(28700, 19805)));
});
