import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { buildRoads, clearingRadius, constraints, inputs } from "./roads.mjs";

const input = await inputs();
const packed = await readFile(new URL("../public/tidefall/vast/roads.gz", import.meta.url));
const roads = JSON.parse(gunzipSync(packed));
const key = ([x, y]) => `${x},${y}`;

test("the reproducible gzip contains compact, bounded, gently varying roads", () => {
  assert.ok(packed.length < 100_000);
  assert.deepEqual(roads, buildRoads(input));
  for (const road of roads) {
    assert.ok(road.length >= 2);
    const radii = road.map(point => point[2]);
    if (road.length > 12) assert.ok(Math.max(...radii) - Math.min(...radii) > 1);
    for (const [i, [x, y, radius]] of road.entries()) {
      assert.ok(x >= 0 && x < 48_000 && y >= 0 && y < 30_000);
      assert.ok(radius >= 20 && radius <= 33);
      if (!i) continue;
      const [u, v, lastRadius] = road[i - 1];
      const step = Math.hypot(x - u, y - v);
      assert.ok(step > 0 && step <= 24 && step < radius + lastRadius);
      assert.ok(Math.abs(radius - lastRadius) <= .7);
    }
  }
});

test("all roads connect at shared junctions and reach the exact 61 approaches", () => {
  const connections = new Map();
  for (const road of roads) {
    for (const point of [road[0], road.at(-1)]) {
      const id = key(point);
      if (!connections.has(id)) connections.set(id, []);
      connections.get(id).push(road);
    }
  }
  const connected = new Set([roads[0]]);
  const centers = new Set();
  for (const road of connected) {
    for (const point of road) centers.add(key(point));
    for (const point of [road[0], road.at(-1)]) {
      for (const neighbor of connections.get(key(point))) connected.add(neighbor);
    }
  }
  assert.equal(connected.size, roads.length);
  assert.equal(input.places.length, 61);
  for (const { x, y, slug } of input.places) assert.ok(centers.has(key([x, y])), slug);
});

test("the measured turns remove the grid steps and retain gradual curves", () => {
  const turns = [];
  for (const road of roads) {
    for (let i = 1; i < road.length - 1; i++) {
      const [a, b, c] = road.slice(i - 1, i + 2);
      const incoming = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const outgoing = Math.atan2(c[1] - b[1], c[0] - b[0]);
      turns.push(Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming))));
    }
  }
  turns.sort((a, b) => a - b);
  const degrees = turn => turn * 180 / Math.PI;
  assert.ok(degrees(turns[Math.floor(turns.length * .95)]) < 12);
  assert.ok(degrees(turns.at(-1)) < 70, `Sharpest turn: ${degrees(turns.at(-1))} degrees`);
});

test("road edges preserve landmark clearings, and centers stay near banks or the surveyed deck", () => {
  const { onStandingWater, onLanding, byBank, clearings } = constraints(input);
  let shoreLength = 0, deckLength = 0;
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const [x, y, radius] = road[i - 1], [u, v, nextRadius] = road[i];
      const length = Math.hypot(x - u, y - v);
      const samples = Math.ceil(length / 2);
      for (let j = 0; j <= samples; j++) {
        const t = j / samples;
        const point = [x + (u - x) * t, y + (v - y) * t];
        const edge = radius + (nextRadius - radius) * t;
        for (const [a, b] of clearings) {
          assert.ok(Math.hypot(point[0] - a, point[1] - b) >= clearingRadius + edge);
        }
        if (j === 0 || !onStandingWater(point)) continue;
        if (onLanding(point)) {
          deckLength += length / samples;
        } else {
          assert.ok(byBank(point), `Road enters standing water at ${point}`);
          shoreLength += length / samples;
        }
      }
    }
  }
  assert.ok(shoreLength < 450, `Shoreline road length: ${shoreLength}`);
  assert.ok(deckLength < 210, `Lakeside landing length: ${deckLength}`);
});
