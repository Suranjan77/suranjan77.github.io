import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { cell, generate, width } from "./vast.mjs";
import { traceRivers } from "./rivers.mjs";

const folder = new URL("../public/tidefall/vast/", import.meta.url);
const [asset, catalogue, terrain] = await Promise.all(
  ["rivers.gz", "places.json", "land.png"].map(name => readFile(new URL(name, folder))),
);
const lines = JSON.parse(gunzipSync(asset));
const places = JSON.parse(catalogue);
const { data } = await sharp(terrain).raw().toBuffer({ resolveWithObject: true });

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const index = (x, y) => Math.floor(x / cell) + width * Math.floor(y / cell);

test("the compact generated asset is reproducible", async () => {
  assert.ok(asset.length < 100_000);
  assert.deepEqual(traceRivers(await generate()), lines);
});

test("reach samples descend, widen from springs, and retain pools and ledges", () => {
  let ledges = 0;
  let pools = 0;
  for (const line of lines) {
    assert.equal(line[0][2], 6);
    assert.ok(line.at(-1)[2] >= 18);
    let poolCrest = 0;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1];
      const b = line[k];
      const spacing = distance(a, b);
      assert.ok(spacing > 0 && spacing <= 24);
      assert.ok(b[3] <= a[3], "A bed rises at " + b.slice(0, 2));
      assert.ok(b[4] >= a[4], "A catchment shrinks at " + b.slice(0, 2));
      if ((a[3] - b[3]) / spacing > .13) ledges++;
      if (a[2] > b[2]) {
        poolCrest = Math.max(poolCrest, a[2]);
        assert.ok(poolCrest - b[2] <= 10);
        pools++;
      } else if (b[2] >= poolCrest) {
        poolCrest = 0;
      }
    }
  }
  assert.ok(pools > 0 && ledges > 0);
});

test("tributaries share the same bed and basin and the trunks reach standing water", () => {
  const channel = new Map();
  for (const line of lines) {
    for (const p of line.slice(0, -1)) {
      const key = p.slice(0, 2).join(",");
      if (!channel.has(key)) channel.set(key, []);
      channel.get(key).push(p);
    }
  }
  let tributaries = 0;
  let mouths = 0;
  for (const line of lines) {
    const [x, y, , bed, basin] = line.at(-1);
    const confluence = channel.get([x, y].join(","))?.some(p => p[3] === bed && p[4] === basin);
    if (confluence) {
      tributaries++;
    } else {
      const ground = data[3 * index(x, y) + 2] % 16;
      assert.ok([4, 5, 12].includes(ground), "No standing water at " + [x, y]);
      mouths++;
    }
  }
  assert.ok(tributaries >= 15 && mouths >= 20);
});

test("rivers stay beside their two named sites and clear approaches and painted plates", () => {
  const points = lines.flat();
  const rectangleDistance = (p, left, top, right, bottom) => Math.hypot(
    Math.max(left - p[0], p[0] - right, 0), Math.max(top - p[1], p[1] - bottom, 0),
  );
  for (const { x, y, slug } of places) {
    const nearest = Math.min(...points.map(p => rectangleDistance(p, x, y - 180, x, y) - p[2]));
    assert.ok(nearest >= 44, "A river crowds the approach at " + slug);
    if (slug === "graphs") assert.ok(nearest < 650);
    if (slug === "reverse-sampling") assert.ok(nearest < 200);
  }
  for (const p of points) assert.ok(rectangleDistance(p, 27000, 18000, 32862, 20406) > p[2]);
});

test("flat reaches bend beyond the rounding of their sampled coordinates", () => {
  let nearlyStraight = 0;
  let windows = 0;
  for (const line of lines) {
    for (const [k, start] of line.entries()) {
      let end = k + 1;
      while (end < line.length && distance(start, line[end]) < 400) end++;
      if (end === line.length || start[3] - line[end][3] > 5) continue;
      windows++;
      const stop = line[end];
      const length = distance(start, stop);
      const bent = line.slice(k + 1, end).some(p =>
        Math.abs((p[0] - start[0]) * (stop[1] - start[1]) - (p[1] - start[1]) * (stop[0] - start[0])) / length > 8,
      );
      if (!bent) nearlyStraight++;
      assert.ok(line.slice(k + 1, end).some(p =>
        Math.abs((p[0] - start[0]) * (stop[1] - start[1]) - (p[1] - start[1]) * (stop[0] - start[0])) / length > 3,
      ), "Straight 400 px reach near " + start.slice(0, 2));
    }
  }
  assert.ok(windows > 1000 && nearlyStraight < windows * .003, nearlyStraight + " of " + windows + " windows are nearly straight");
});

test("flat reaches avoid consecutive sharp bends in opposite directions", () => {
  const site = places.find(p => p.slug === "reverse-sampling");
  let switchbacks = 0;
  let nearLanding = 0;
  for (const line of lines) {
    const along = [0];
    for (let k = 1; k < line.length; k++) along.push(along[k - 1] + distance(line[k - 1], line[k]));
    let previousTurn = 0;
    let previousPosition = -Infinity;
    for (const [k, [x, y]] of line.entries()) {
      let a = k;
      let b = k;
      while (a > 0 && along[k] - along[a] < 75) a--;
      while (b < line.length - 1 && along[b] - along[k] < 75) b++;
      if (along[k] - along[a] < 75 || along[b] - along[k] < 75 || line[a][3] - line[b][3] > 5) continue;
      const ux = x - line[a][0], uy = y - line[a][1];
      const vx = line[b][0] - x, vy = line[b][1] - y;
      const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
      if (Math.abs(turn) < .65) continue;
      if (turn * previousTurn < 0 && along[k] - previousPosition < 175) {
        switchbacks++;
        if (Math.hypot(x - site.x, y - site.y) < 1700) nearLanding++;
      }
      previousTurn = turn;
      previousPosition = along[k];
    }
  }
  assert.equal(nearLanding, 0);
  assert.ok(switchbacks <= 10, "Short switchbacks across the map: " + switchbacks);
});
