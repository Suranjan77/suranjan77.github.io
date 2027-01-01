import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { cell, height, steps, width } from "./vast.mjs";

const folder = new URL("../public/tidefall/vast/", import.meta.url);
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const coordinate = index => [(index % width + .5) * cell, (Math.floor(index / width) + .5) * cell];
export const indexAt = ([x, y]) => Math.floor(y / cell) * width + Math.floor(x / cell);
const lerp = (a, b, t) => a + (b - a) * t;
const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
function sample(a, b, maxStep = 2) {
  const count = Math.max(1, Math.ceil(distance(a, b) / maxStep));
  return Array.from({ length: count }, (_, i) => between(a, b, (i + 1) / count));
}

export async function inputs() {
  const [image, current, catalogue] = await Promise.all(
    ["land.png", "flow.gz", "places.json"].map(name => readFile(new URL(name, folder))),
  );
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height || info.channels !== 3) {
    throw new Error("Unexpected format for Tidefall terrain");
  }
  return {
    material: index => data[index * 3 + 2] & 15,
    places: JSON.parse(catalogue),
    // The old road overlay marks a river crossing and a lakeside deck identically.
    flow: gunzipSync(current),
  };
}

function traceNetwork(material) {
  const isRoad = index => material(index) === 11 || material(index) === 12;
  const graph = new Map();
  for (let i = 0; i < width * height; i++) {
    if (!isRoad(i)) continue;
    const x = i % width, y = Math.floor(i / width);
    graph.set(i, steps.flatMap(([dx, dy]) => {
      if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) return [];
      // Discard diagonal shortcuts across the inside of an existing bend.
      if (dx && dy && (isRoad(i + dx) || isRoad(i + dy * width))) return [];
      const neighbor = i + dx + dy * width;
      return isRoad(neighbor) ? [neighbor] : [];
    }));
  }

  const seen = new Set();
  const edge = (a, b) => Math.min(a, b) * width * height + Math.max(a, b);
  const chains = [];
  for (const [start, neighbors] of graph) {
    if (neighbors.length === 2) continue;
    for (const first of neighbors) {
      if (seen.has(edge(start, first))) continue;
      const chain = [start];
      let previous = start, next = first;
      while (!seen.has(edge(previous, next))) {
        seen.add(edge(previous, next));
        chain.push(next);
        const links = graph.get(next);
        if (links.length !== 2) break;
        [previous, next] = [next, links.find(link => link !== previous)];
      }
      chains.push(chain);
    }
  }
  const degrees = [...graph.values()].reduce((sum, neighbors) => sum + neighbors.length, 0);
  if (seen.size * 2 !== degrees) throw new Error("Untraced roads in the terrain");
  return chains;
}

export const clearingRadius = 86;
const maxRadius = 33;

export function constraints({ material, flow, places }) {
  const clearings = places.map(({ x, y }) => [x, y - 180]);
  const attention = places.find(({ slug }) => slug === "self-attention");
  const landing = [attention.x, attention.y];
  const onStandingWater = point => {
    const index = indexAt(point);
    const ground = material(index);
    return ground === 5 || ground === 4 && !flow[index] || ground === 12 && !flow[index];
  };
  const onLanding = point => distance(point, landing) < 160 && material(indexAt(point)) !== 5;
  const byBank = ([x, y], tolerance = 15) => material(indexAt([x, y])) === 4 &&
    steps.some(([dx, dy]) => !onStandingWater([x + tolerance * dx, y + tolerance * dy]));
  const canUse = point => {
    const [x, y] = point;
    return x >= 0 && y >= 0 && x < width * cell && y < height * cell &&
      (!onStandingWater(point) || onLanding(point) || byBank(point, 13)) &&
      clearings.every(([u, v]) => Math.abs(x - u) >= clearingRadius + maxRadius ||
        Math.abs(y - v) >= clearingRadius + maxRadius || Math.hypot(x - u, y - v) >= clearingRadius + maxRadius);
  };
  return { canUse, onStandingWater, onLanding, byBank, clearings };
}

function softenedKnots(points, fixed, phase) {
  const offsets = [0];
  for (let i = 1; i < points.length; i++) {
    offsets.push(offsets[i - 1] + distance(points[i - 1], points[i]));
  }
  const anchors = offsets.filter((_, i) => fixed[i]);
  return points.map((point, i) => {
    if (fixed[i]) return point;
    // A broad window rounds terrain-grid corners, with a smaller normal
    // displacement keeping long, straight corridors from reading as grids.
    let x = 0, y = 0, total = 0;
    for (let j = Math.max(0, i - 9); j <= Math.min(points.length - 1, i + 9); j++) {
      const weight = Math.exp(-.5 * ((offsets[i] - offsets[j]) / 155) ** 2);
      x += points[j][0] * weight;
      y += points[j][1] * weight;
      total += weight;
    }
    const before = points[Math.max(0, i - 4)], after = points[Math.min(points.length - 1, i + 4)];
    const span = distance(before, after) || 1;
    const offset = offsets[i];
    const nearest = Math.min(...anchors.map(anchor => Math.abs(anchor - offset)));
    const envelope = Math.sin(Math.min(1, nearest / 270) * Math.PI / 2) ** 2;
    const nx = -(after[1] - before[1]) / span, ny = (after[0] - before[0]) / span;
    const shift = (x / total - point[0]) * nx + (y / total - point[1]) * ny;
    const drift = envelope * (52 * Math.sin(offset / 171 + phase) + 31 * Math.sin(offset / 347 - phase));
    return [point[0] + nx * (shift + drift), point[1] + ny * (shift + drift)];
  });
}

function fitKnots(original, targets, canUse) {
  const result = original.slice();
  for (const strength of [.45, .75, 1, 1]) {
    for (let i = 1; i < result.length - 1; i++) {
      const point = between(original[i], targets[i], strength);
      if (canUse(point) &&
          distance(result[i - 1], point) >= 22 && distance(point, result[i + 1]) >= 22 &&
          sample(result[i - 1], point).every(canUse) &&
          sample(point, result[i + 1]).every(canUse)) result[i] = point;
    }
  }
  return result;
}

function evenSpacing(points) {
  const offsets = [0];
  for (let i = 1; i < points.length; i++) {
    offsets.push(offsets[i - 1] + distance(points[i - 1], points[i]));
  }
  const total = offsets.at(-1);
  const count = Math.max(1, Math.ceil(total / 18));
  let next = 1;
  return Array.from({ length: count + 1 }, (_, i) => {
    if (i === count) return points.at(-1);
    const target = total * i / count;
    while (target > offsets[next]) next++;
    return between(points[next - 1], points[next], (target - offsets[next - 1]) / (offsets[next] - offsets[next - 1]));
  });
}

function bezier(a, p, q, b, t) {
  const middle = between(p, q, t);
  return between(between(between(a, p, t), middle, t), between(middle, between(q, b, t), t), t);
}

function curve(points, fixed, canUse) {
  const result = [points[0]];
  let section = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const before = points[i - 2] ?? a, after = points[i + 1] ?? b;
    const length = distance(a, b);
    let accepted = null;
    for (const tension of [.32, .16, 0]) {
      // Adjacent cubic segments share the same tangent direction at each knot.
      const k = Math.min(1, length / (distance(before, b) || 1));
      const m = Math.min(1, length / (distance(a, after) || 1));
      const p = a.map((v, axis) => v + tension * k * (b[axis] - before[axis]));
      const q = b.map((v, axis) => v - tension * m * (after[axis] - a[axis]));
      const count = Math.max(1, Math.ceil(3 * Math.max(distance(a, p), distance(p, q), distance(q, b)) / 18));
      const segment = Array.from({ length: count }, (_, n) => {
        const t = (n + 1) / count;
        return bezier(a, p, q, b, t);
      });
      if (segment.every((end, n) => sample(segment[n - 1] ?? a, end).every(canUse))) {
        accepted = segment;
        break;
      }
    }
    if (!accepted) throw new Error(`Road has no safe curve between ${a} and ${b}`);
    section.push(...accepted);
    if (fixed[i]) {
      const even = evenSpacing(section);
      const safe = even.slice(1).every((end, n) => sample(even[n], end).every(canUse));
      result.push(...(safe ? even : section).slice(1));
      section = [section.at(-1)];
    }
  }
  return result;
}

function widths(points, phase) {
  let offset = 0;
  return points.map(([x, y], i) => {
    if (i) offset += distance(points[i - 1], points[i]);
    const radius = 27 + 3.5 * Math.sin(offset / 297 + phase) + 2 * Math.sin(offset / 114 + phase * .5);
    return [Math.round(x), Math.round(y), Math.round(radius * 10) / 10];
  }).filter(([x, y], i, all) => i === 0 || x !== all[i - 1][0] || y !== all[i - 1][1]);
}

function relax(points, anchors, canUse) {
  const fixed = new Set(anchors.map(point => point.join(",")));
  const result = points.slice();
  const pinned = new Set();
  for (let i = 5; i < points.length - 5; i++) {
    const point = points[i];
    if (!fixed.has(point.join(","))) continue;
    // The approach is a point on the road. Give the road one tangent across
    // it, so smoothing either side cannot turn the approach into a spur.
    for (const count of [5, 4, 3]) {
      const a = points[i - count], b = points[i + count];
      const run = distance(a, b);
      if (run === 0) continue;
      const dx = (b[0] - a[0]) / run, dy = (b[1] - a[1]) / run;
      const la = distance(a, point) / 3, lb = distance(point, b) / 3;
      const q = [point[0] - la * dx, point[1] - la * dy];
      const p = [point[0] + lb * dx, point[1] + lb * dy];
      const newArc = [
        ...Array.from({ length: count }, (_, j) => bezier(a, between(a, point, .33), q, point, j / count)),
        ...Array.from({ length: count }, (_, j) => bezier(point, p, between(point, b, .67), b, j / count)),
        b,
      ];
      if (!newArc.slice(1).every((end, j) =>
        distance(newArc[j], end) < 22 && sample(newArc[j], end).every(canUse))) continue;
      result.splice(i - count, newArc.length, ...newArc);
      for (let j = -1; j <= 1; j++) pinned.add(i + j);
      break;
    }
  }
  for (let round = 0; round < 22; round++) {
    for (let i = 1; i < result.length - 1; i++) {
      if (fixed.has(points[i].join(",")) || pinned.has(i)) continue;
      const before = result[i - 1], after = result[i + 1];
      const previous = result[i];
      const point = between(previous, between(before, after, .5), .42);
      if (distance(previous, point) < .15) continue;
      if (distance(before, point) < 21.5 && distance(point, after) < 21.5 &&
          sample(before, point).every(canUse) && sample(point, after).every(canUse)) result[i] = point;
    }
  }
  return result;
}

export function buildRoads(input) {
  const { places, material } = input;
  const siteCoordinates = new Map(places.map(({ x, y }) => [indexAt([x, y]), [x, y]]));
  const { canUse } = constraints(input);
  return traceNetwork(material).map((chain, order) => {
    const original = chain.map(index => siteCoordinates.get(index) ?? coordinate(index));
    const fixed = chain.map((index, i) => i === 0 || i === chain.length - 1 || siteCoordinates.has(index));
    const phase = order * 2.39996;
    const targets = softenedKnots(original, fixed, phase);
    const points = curve(fitKnots(original, targets, canUse), fixed, canUse);
    return widths(relax(points, original.filter((_, i) => fixed[i]), canUse), phase);
  });
}

async function main() {
  const roads = buildRoads(await inputs());
  const bytes = gzipSync(JSON.stringify(roads), { level: 9 });
  const path = new URL("roads.gz", folder);
  if (bytes.length >= 100_000) throw new Error(`Roads over budget: ${bytes.length} bytes`);
  if (process.argv.includes("--check")) {
    if (!(await readFile(path)).equals(bytes)) throw new Error("Run node scripts/roads.mjs to regenerate roads");
  } else {
    await writeFile(path, bytes);
  }
  console.log(`${roads.length} road curves, ${bytes.length} bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
