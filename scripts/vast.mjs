import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { places as inventory } from "./places.mjs";

export const width = 800;
export const height = 500;
export const cell = 60;
export const steps = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const size = width * height;
const at = (x, y) => y * width + x;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));

function random(x, y, seed) {
  let n = Math.imul(x + 463, 374761393) ^ Math.imul(y + 613, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, span, seed) {
  const i = Math.floor(x / span), j = Math.floor(y / span);
  const u = smooth(x / span - i), v = smooth(y / span - j);
  return mix(mix(random(i, j, seed), random(i + 1, j, seed), u),
    mix(random(i, j + 1, seed), random(i + 1, j + 1, seed), u), v);
}

function texture(x, y, span, seed) {
  return .64 * noise(x, y, span, seed) + .25 * noise(x, y, span / 2, seed + 1) +
    .11 * noise(x, y, span / 4, seed + 2);
}

const lakeBank = [2830, 2700, 2690, 2740, 2800, 2680, 2640, 2720, 2780, 2810, 2750, 2730, 2780,
  2750, 2710, 2770, 2860, 2840, 2910, 3020, 3080, 2990, 3010, 3110, 3170];
const countries = [[166, 239], [214, 405], [390, 99], [581, 332], [381, 417]];
const ridge = [[167, 94, 105, 72, 48], [255, 80, 174, 69, 46], [332, 104, 185, 59, 52],
  [410, 62, 233, 56, 58], [484, 93, 193, 61, 49], [555, 76, 184, 54, 52], [634, 106, 117, 53, 62],
  [353, 190, 119, 75, 37], [92, 204, 78, 60, 55], [149, 355, 65, 55, 58], [698, 250, 97, 64, 53]];

function landscape() {
  const ground = new Float32Array(size);
  const still = new Uint8Array(size);
  const country = new Uint8Array(size);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = at(x, y);
      const wx = x + 61 * (texture(x, y, 103, 10) - .5);
      const wy = y + 57 * (texture(x, y, 109, 15) - .5);
      const bays = 18 * (noise(x, y, 124, 77) - .5) + 5 * (noise(x, y, 33, 78) - .5);
      const headland = 36 * Math.exp(-(((x - 687) / 104) ** 2 + ((y - 404) / 84) ** 2));
      const coast = (1 - Math.hypot((wx - 401) / 379, (wy - 245) / 237)) * 128 + bays + headland;
      const oval = (Math.hypot((wx - 586) / 138, (wy - 338) / 104) - 1) * 76 +
        12 * (texture(x, y, 60, 93) - .5);
      const localY = (y + .5) * cell - 18000;
      const sample = clamp(localY / 100, 0, 23.999);
      const shore = 27000 + mix(lakeBank[Math.floor(sample)], lakeBank[Math.floor(sample) + 1], sample % 1);
      const surveyed = (shore / cell - x - .5) * .84;
      const surveyWeight = smooth((92 - Math.abs(x - 510)) / 49) *
        smooth((46 - Math.abs(localY / cell - 20)) / 25.8);
      const lagoon = mix(oval, surveyed, surveyWeight);
      let uplift = 0;
      for (const [cx, cy, peak, spreadX, spreadY] of ridge) {
        const dx = (wx - cx) / spreadX, dy = (wy - cy) / spreadY;
        uplift = Math.max(uplift, peak * Math.exp(-dx * dx - dy * dy));
      }
      const bedrock = texture(x, y, 47, 30);
      const ribs = 1 - Math.abs(2 * noise(wx, wy, 24, 490) - 1);
      const relief = uplift * (.50 + .77 * bedrock + .11 * ribs) +
        39 * (texture(x, y, 63, 45) - .5) + 9 * (texture(x, y, 18, 82) - .5);
      const base = Math.max(0, Math.min(coast, lagoon)) * .4;
      const highland = 30 + base + relief * smooth(Math.min(coast, lagoon) / 37);
      ground[i] = mix(Math.min(coast, 30 + lagoon), highland, smooth(Math.min(coast, lagoon) / 24));
      if (coast <= 0) still[i] = coast > -7 ? 4 : 5;
      else if (lagoon <= 0) still[i] = lagoon > -6 ? 4 : 5;
      if (still[i]) ground[i] = Math.min(coast, lagoon + 30);
      let best = Infinity;
      for (const [c, [cx, cy]] of countries.entries()) {
        const distance = Math.hypot(wx - cx, (wy - cy) * 1.2) * (c === 3 ? .69 : 1);
        if (distance < best) {
          best = distance;
          country[i] = c;
        }
      }
    }
  }
  return { ground, still, country };
}

class Heap {
  keys = [];
  values = [];
  get length() { return this.keys.length; }
  push(key, value) {
    let k = this.keys.length;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (this.keys[p] <= key) break;
      this.keys[k] = this.keys[p];
      this.values[k] = this.values[p];
      k = p;
    }
    this.keys[k] = key;
    this.values[k] = value;
  }
  pop() {
    const result = this.values[0];
    const key = this.keys.pop(), value = this.values.pop();
    if (!this.keys.length) return result;
    let k = 0;
    while (2 * k + 1 < this.keys.length) {
      let child = 2 * k + 1;
      if (this.keys[child + 1] < this.keys[child]) child++;
      if (key <= this.keys[child]) break;
      this.keys[k] = this.keys[child];
      this.values[k] = this.values[child];
      k = child;
    }
    this.keys[k] = key;
    this.values[k] = value;
    return result;
  }
}

function neighbour(i, d) {
  const [dx, dy] = steps[d];
  const x = i % width + dx, y = Math.floor(i / width) + dy;
  return x >= 0 && x < width && y >= 0 && y < height ? at(x, y) : -1;
}

function drain(ground, still) {
  // A priority flood links each hollow to a lake or the sea over its lowest spill.
  const heap = new Heap();
  const spill = new Float32Array(size);
  const order = new Int32Array(size);
  const visited = still.slice();
  const down = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    if (still[i]) {
      spill[i] = ground[i];
      heap.push(spill[i], i);
    }
  }
  let count = 0;
  while (heap.length) {
    const i = heap.pop();
    order[count++] = i;
    for (let d = 0; d < 8; d++) {
      const j = neighbour(i, d);
      if (j < 0 || visited[j]) continue;
      visited[j] = 1;
      down[j] = (d + 4) % 8 + 1;
      spill[j] = Math.max(ground[j], spill[i] + .016);
      heap.push(spill[j], j);
    }
  }
  const area = new Uint32Array(size).fill(1);
  const flow = new Uint8Array(size);
  const water = still.slice();
  for (let k = count - 1; k >= 0; k--) {
    const i = order[k];
    if (still[i]) continue;
    // Prefer the steepest true descent where the flood found an open lower route.
    let best = 0;
    for (let d = 0; d < 8; d++) {
      const j = neighbour(i, d);
      if (j < 0 || spill[j] >= spill[i]) continue;
      const fall = (ground[i] - ground[j]) / (d % 2 ? Math.SQRT2 : 1);
      if (fall > best) {
        best = fall;
        down[i] = d + 1;
      }
    }
    area[neighbour(i, down[i] - 1)] += area[i];
  }
  for (let k = 0; k < count; k++) {
    const i = order[k];
    if (still[i] || area[i] < 675) continue;
    const j = neighbour(i, down[i] - 1);
    flow[i] = down[i];
    water[i] = 4;
    ground[i] = Math.max(ground[j] + .04, ground[i] - Math.min(3.5, .11 * Math.sqrt(area[i])));
  }
  // Smooth the bed cut into its immediate dry banks.
  for (let i = 0; i < size; i++) {
    if (water[i]) continue;
    let bank = ground[i];
    for (let d = 0; d < 8; d++) {
      const j = neighbour(i, d);
      if (j >= 0 && flow[j]) bank = Math.min(bank, mix(ground[i], ground[j] + 1.8, .36));
    }
    ground[i] = bank;
  }
  return { water, flow, area };
}

const waypoints = [
  [[139, 230], [206, 254], [235, 296]],
  [[177, 346], [204, 405], [264, 411]],
  [[275, 160], [307, 136], [295, 89], [325, 75], [365, 115], [383, 146], [419, 170], [455, 131],
    [469, 102], [510, 121], [537, 102], [566, 111]],
  [[692, 194], [651, 215], [623, 194], [583, 224], [542, 207], [505, 236], [467, 272],
    [30049 / cell, 19722 / cell], [453, 354], [482, 400], [529, 435], [656, 456]],
  [[343, 406], [396, 427]],
];
const attention = { x: 30049, y: 19722 };

function waymark(country, lane, count, attentionIndex) {
  // Keep the archaeologists' lake survey intact. The two neighbours
  // approach from the hills and the marsh beyond the painted shore.
  if(country===3 && lane===attentionIndex-1)return [444,279];
  if(country===3 && lane===attentionIndex+1)return [439,339];
  const anchors = waypoints[country];
  let distance = lane * (anchors.length - 1) / Math.max(1, count - 1);
  if (country === 3) {
    const shore = 7;
    distance = lane <= attentionIndex ? lane * shore / attentionIndex :
      shore + (lane - attentionIndex) * (anchors.length - 1 - shore) / (count - 1 - attentionIndex);
  }
  const start = Math.min(anchors.length - 2, Math.floor(distance));
  const [x, y] = anchors[start], [u, v] = anchors[start + 1];
  return [Math.floor(mix(x, u, distance - start)), Math.floor(mix(y, v, distance - start))];
}

function street(start, end, ground, still, water, reserved, roads) {
  const heap = new Heap();
  const from = new Int32Array(size).fill(-1);
  const cost = new Float32Array(size).fill(Infinity);
  const closed = new Uint8Array(size);
  const tx = end % width, ty = Math.floor(end / width);
  const estimate = i => .62 * Math.hypot(i % width - tx, Math.floor(i / width) - ty);
  cost[start] = 0;
  heap.push(estimate(start), start);
  while (heap.length) {
    const i = heap.pop();
    if (i === end) break;
    if (closed[i]) continue;
    closed[i] = 1;
    for (let d = 0; d < 8; d++) {
      const j = neighbour(i, d);
      if (j < 0 || closed[j] || reserved[j] || still[j] === 5 && j !== end) continue;
      const slope = Math.abs(ground[j] - ground[i]);
      if (slope > 13 && end !== j) continue;
      const crossing = still[j] ? 30 : water[j] ? 5 : 0;
      const distance = (d % 2 ? Math.SQRT2 : 1) * (roads[j] ? .63 : 1);
      const next = cost[i] + distance + slope * slope * .13 + crossing;
      if (next >= cost[j]) continue;
      cost[j] = next;
      from[j] = i;
      heap.push(next + estimate(j), j);
    }
  }
  if (from[end] < 0) throw new Error(`No road from ${start % width},${Math.floor(start / width)} to ${tx},${ty}`);
  for (let i = end; i !== start; i = from[i]) roads[i] = 1;
  roads[start] = 1;
}

export async function generate() {
  const { ground, still, country } = landscape();
  const { water, flow, area } = drain(ground, still);
  const roads = new Uint8Array(size);
  const reserved = new Uint8Array(size);
  const attentionCell = at(Math.floor(attention.x / cell), Math.floor(attention.y / cell));
  const occupied = new Set([attentionCell]);
  const byCountry = countries.map((_, region) => inventory.filter(place => place.region === region));
  const routes = byCountry.map((list, c) => list.map(({ slug }, lane) => {
    const [x, y] = waymark(c, lane, list.length, list.findIndex(place => place.slug === "self-attention"));
    let chosen = 0, best = Infinity;
    for (let dy = -48; dy <= 48; dy++) {
      for (let dx = -48; dx <= 48; dx++) {
        const i = at(x + dx, y + dy);
        if(slug!=="self-attention" && Math.abs(x+dx-499)<66 && Math.abs(y+dy-320)<30)continue;
        if (water[i] || reserved[i] || country[i] !== c) continue;
        if (ground[i] > 180 || water[i - width * 3]) continue;
        if ([...occupied].some(j => Math.hypot(j % width - i % width, Math.floor(j / width) - Math.floor(i / width)) < 15.1)) continue;
        const elevation = Math.abs(ground[i] - ground[i - width * 3]);
        const score = dx * dx + dy * dy + elevation ** 2;
        if (score < best) {
          best = score;
          chosen = i;
        }
      }
    }
    if (slug === "self-attention") {
      chosen = attentionCell;
      for (let d = 0; d <= 5; d++) {
        const j = chosen - d;
        if (still[j]) still[j] = water[j] = 4;
      }
      still[at(498, 330)] = water[at(498, 330)] = flow[at(498, 330)] = 0;
      // The existing painted pavilions sit on the lake shelf. A lakeside deck
      // meets the door, with its landmark on a dry pier immediately to the north.
      for (let k = 2; k <= 4; k++) {
        for (let d = -1; d <= 1; d++) {
          const j = chosen - width * k + d;
          still[j] = water[j] = flow[j] = 0;
          ground[j] = 30.2;
        }
      }
    }
    if (!chosen) throw new Error(`No site for ${slug}`);
    occupied.add(chosen);
    const site = chosen - width * 3;
    for (let k = -1; k <= 1; k++) {
      for (let d = -1; d <= 1; d++) {
        const i = site + k * width + d;
        if (!water[i] && !occupied.has(i)) reserved[i] = 1;
      }
    }
    return { i: chosen, slug, country: c };
  }));

  for (const route of routes) {
    for (let k = 1; k < route.length; k++) street(route[k - 1].i, route[k].i, ground, still, water, reserved, roads);
  }
  for (const [a, ai, b, bi] of [[0,-1,1,0], [0,0,2,0], [2,-1,3,0], [3,-1,4,-1], [1,-1,4,0]]) {
    street(routes[a].at(ai).i, routes[b].at(bi).i, ground, still, water, reserved, roads);
  }

  const rgb = Buffer.alloc(size * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = at(x, y);
      const g = ground[i];
      const west = ground[at(Math.max(0, x - 2), y)], east = ground[at(Math.min(width - 1, x + 2), y)];
      const north = ground[at(x, Math.max(0, y - 2))], south = ground[at(x, Math.min(height - 1, y + 2))];
      const slope = Math.hypot(east - west, south - north);
      const wetBank = area[i] > 120 || steps.some((_, d) => water[neighbour(i, d)]);
      const cover = texture(x, y, 38, 47);
      const flowers = texture(x, y, 15, 31);
      const field = texture(x, y, 73, 62);
      let material = flowers > .58 ? 1 : 0;
      if (cover > .52 + (wetBank ? .12 : 0) && g > 16 && g < 126) material = 2;
      if (field > .56 && g > 14 && g < 56 && slope < 5 && country[i] !== 2 && !wetBank) material = 10;
      if (wetBank && g < 65 && cover > .46) material = 3;
      if (g < 5 || wetBank && g > 28 && g < 35 && cover < .48) material = 6;
      if (slope > 15 && g > 66) material = g > 162 ? 8 : 7;
      if (g > 195 + 11 * cover) material = 9;
      // A high pass may have a stone foundation. Never paint a square
      // patch of green grass into the snow to reserve a building site.
      if (water[i]) material = water[i];
      if (roads[i]) material = water[i] ? 12 : 11;
      rgb[3 * i] = Math.round(clamp(g + 16, 0, 255));
      // Upper-left sun. Sample the horizon along the light ray as well as the
      // surface normal so a high ridge casts a shadow on the terrain behind it.
      let shadow = 0;
      if (!water[i]) {
        for (const step of [2, 4, 7, 11, 16, 23, 33, 47, 66]) {
          const u = x - step, v = y - Math.round(step * .79);
          if (u < 0 || v < 0) break;
          shadow = Math.max(shadow, ground[at(u, v)] - g - step * 1.02);
        }
      }
      const sun = water[i] ? 0 : (east - west + .83 * (south - north)) * 2.7 - Math.min(26, shadow * 1.4);
      rgb[3 * i + 1] = Math.round(clamp(128 + sun, 58, 212));
      rgb[3 * i + 2] = material + country[i] * 16;
    }
  }
  const places = routes.flat().map(({ i, slug, country }) => ({
    x: slug === "self-attention" ? attention.x : (i % width + .5) * cell,
    y: slug === "self-attention" ? attention.y : (Math.floor(i / width) + .5) * cell,
    slug, country,
  }));
  const land = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
  return { land, places, rgb, flow, area };
}

async function main() {
  const out = new URL("../public/tidefall/vast/", import.meta.url);
  const { land, places, flow } = await generate();
  const compressedFlow = gzipSync(flow, { level: 9 });
  const json = JSON.stringify(places) + "\n";
  if (process.argv.includes("--check")) {
    if (!(await readFile(new URL("land.png", out))).equals(land) ||
      !(await readFile(new URL("flow.gz", out))).equals(compressedFlow) ||
      (await readFile(new URL("places.json", out), "utf8")) !== json) throw new Error("Run node scripts/vast.mjs to regenerate the world");
  } else {
    await mkdir(out, { recursive: true });
    await Promise.all([
      writeFile(new URL("land.png", out), land),
      writeFile(new URL("flow.gz", out), compressedFlow),
      writeFile(new URL("places.json", out), json),
    ]);
  }
  console.log(`${places.length} places, ${land.length} terrain bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
