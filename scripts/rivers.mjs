import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { cell, generate, steps, width } from "./vast.mjs";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const point = i => [(i % width + .5) * cell, (Math.floor(i / width) + .5) * cell];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (value, scale = 1) => Math.round(value * scale) / scale;

function catmull(a, b, c, d, t) {
  return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d +
    t * (3 * b - 3 * c + d - a)));
}

export function traceRivers({ places, rgb, flow, area }) {
  const upstream = new Map();
  const outlets = [];
  const next = i => {
    const [dx, dy] = steps[flow[i] - 1];
    return i + dx + dy * width;
  };
  const material = i => rgb[3 * i + 2] % 16;
  const elevation = i => rgb[3 * i];
  for (const [i, direction] of flow.entries()) {
    if (!direction) continue;
    const downstream = next(i);
    if (flow[downstream]) {
      if (!upstream.has(downstream)) upstream.set(downstream, []);
      upstream.get(downstream).push(i);
    } else {
      outlets.push(i);
    }
  }
  const largestFirst = (a, b) => area[b] - area[a];
  for (const tributaries of upstream.values()) tributaries.sort(largestFirst);

  const lines = [];
  const junctions = new Map();
  function trace(tail, outlet, tributary = false) {
    const cells = [];
    for (let i = tail; i !== undefined; i = upstream.get(i)?.[0]) cells.push(i);
    cells.reverse();
    if (tributary ? cells.length < 16 || area[tail] < 990 : area[tail] < 850) return;
    // A short fork beside a channel reads as a duplicate strand at map scale.
    if (tributary && cells.length < 32) {
      const nearParent = cells.filter(i => [...junctions.values()].some(p => distance(point(i), p) < 170));
      if (nearParent.length > cells.length * .6) return;
    }
    cells.push(outlet);

    const base = cells.map(point);
    if (tributary) base[base.length - 1] = junctions.get(outlet);
    const progress = [0];
    for (let k = 1; k < base.length; k++) progress.push(progress[k - 1] + distance(base[k], base[k - 1]));
    const last = cells.length - 1;
    const phase = tail % 67;
    // Tributaries meet the same channel bed as their trunk. A larger catchment
    // cuts a deeper bed, with depth capped once the river is fully established.
    const heights = cells.map(i => elevation(i) - Math.min(4, .65 * (area[i] / 675) ** .54));
    let radius = 0;
    const radii = cells.map((i, k) => {
      const basin = area[k === last && tributary ? tail : i];
      const full = Math.min(62, 11 + 30 * (basin / 9000) ** .53);
      radius = Math.max(radius, mix(6, full, smooth(clamp(progress[k] / 720, 0, 1))));
      const tidal = tributary ? 0 : smooth(clamp(1 - (progress[last] - progress[k]) / 470, 0, 1));
      return radius + 14 * tidal;
    });
    const pockets = [];
    for (let k = 6; k < last - 6; k++) {
      const drop = heights[k - 4] - heights[k];
      const pool = heights[k] - heights[k + 4] < 1.3;
      if (drop < 4 || !pool || radii[k] < 17 || material(cells[k]) === 12) continue;
      if (pockets.length && k - pockets.at(-1) < 12) continue;
      pockets.push(k);
    }
    for (const middle of pockets) {
      for (let k = middle - 2; k <= middle + 5; k++) {
        const falloff = Math.abs(k - middle) / (k < middle ? 2 : 5);
        radii[k] += 10 * (1 - smooth(falloff));
      }
    }

    // Take the curve from the drainage cells, then bend the low-gradient reaches
    // sideways at two scales. Pin the old bridge decks and the actual outlets.
    const pins = base.map((_, k) => k === last || material(cells[k]) === 12);
    const flats = base.map((_, k) => {
      const a = Math.max(0, k - 5);
      const b = Math.min(last, k + 5);
      const slope = (heights[a] - heights[b]) / Math.max(1, progress[b] - progress[a]);
      return 1 - smooth(clamp(slope / .035, 0, 1));
    });
    const angles = [phase];
    const wavelength = 80 + (tail % 113) * .56;
    for (let k = 1; k <= last; k++) {
      const localWave = wavelength + 22 * flats[k] + 14 * Math.sin(progress[k] / 710 + phase);
      angles.push(angles[k - 1] + (progress[k] - progress[k - 1]) / localWave);
    }
    const curve = base.map(([x, y], k) => {
      if (pins[k]) return [x, y];
      const a = Math.max(0, k - 5);
      const b = Math.min(last, k + 5);
      const [ax, ay] = base[a];
      const [bx, by] = base[b];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const flat = flats[k];
      let freedom = smooth(clamp((progress[last] - progress[k]) / 240, 0, 1));
      for (let j = a; j < Math.min(last, b + 1); j++) {
        if (pins[j]) freedom = Math.min(freedom, smooth(clamp(Math.abs(progress[j] - progress[k]) / 320, 0, 1)));
      }
      const angle = angles[k];
      const bend = freedom * (5 + flat * (25 + .72 * radii[k])) *
        (Math.sin(angle) + .12 * Math.sin(2.07 * angle));
      let sx = 0;
      let sy = 0;
      let total = 0;
      for (let j = a; j <= b; j++) {
        const weight = 6 - Math.abs(j - k);
        sx += base[j][0] * weight;
        sy += base[j][1] * weight;
        total += weight;
      }
      const dx = sx / total - x;
      const dy = sy / total - y;
      const follow = freedom * mix(.55, .94, flat) * Math.min(1, 90 / Math.max(1, Math.hypot(dx, dy)));
      return [x + dx * follow - (by - ay) * bend / length,
        y + dy * follow + (bx - ax) * bend / length];
    });

    // Break the few flats where an existing bend cancels the lateral drift.
    for (let k = 0; k < last - 5; k++) {
      let end = k + 5;
      while (end < last && distance(curve[k], curve[end]) < 355) end++;
      const a = curve[k];
      const b = curve[end];
      const length = distance(a, b);
      if (length < 355 || length > 445 || heights[k] - heights[end] > 5) continue;
      const nx = (a[1] - b[1]) / length;
      const ny = (b[0] - a[0]) / length;
      const interior = curve.slice(k + 1, end);
      if (interior.some(([x, y], j) => pins[k + 1 + j] || Math.abs((x - a[0]) * nx + (y - a[1]) * ny) > 14)) continue;
      const side = Math.sin(progress[k] / 193 + phase) < 0 ? -1 : 1;
      for (const [j, p] of interior.entries()) {
        const t = (progress[k + j + 1] - progress[k]) / (progress[end] - progress[k]);
        const offset = side * 26 * Math.sin(Math.PI * t) ** 2;
        p[0] += offset * nx;
        p[1] += offset * ny;
      }
      k = end - 2;
    }

    // Move a whole short reach to the same side of a clearing, so a spring
    // cannot clip a dry door, its landmark, or the path between the two.
    for (const { x, y } of places) {
      const clearing = [x, y - 90];
      let closest = -1;
      let near = 280;
      for (const [k, [px, py]] of curve.entries()) {
        const d = Math.hypot(px - x, Math.max(0, y - 180 - py, py - y)) - radii[k];
        if (d >= near) continue;
        near = d;
        closest = k;
      }
      if (closest < 0) continue;
      const a = curve[Math.max(0, closest - 2)];
      const b = curve[Math.min(last, closest + 2)];
      const length = distance(a, b) || 1;
      let nx = (a[1] - b[1]) / length;
      let ny = (b[0] - a[0]) / length;
      const signed = (curve[closest][0] - x) * nx + (curve[closest][1] - clearing[1]) * ny;
      if (signed < 0) { nx = -nx; ny = -ny; }
      const clearance = 98 + 90 * Math.abs(ny) + radii[closest];
      const offset = Math.max(0, clearance - Math.abs(signed));
      for (const [k, p] of curve.entries()) {
        if (k === last) continue;
        const t = Math.abs(progress[k] - progress[closest]) / 560;
        if (t < 1) {
          const shift = offset * (1 - smooth(t));
          p[0] += nx * shift;
          p[1] += ny * shift;
        }
      }
      // An oblique approach can still clip the end of the clearing after its
      // longer bend, so keep the bank outside the rounded ends as well.
      for (const [k, p] of curve.entries()) {
        if (k === last) continue;
        const py = clamp(p[1], y - 180, y);
        const dx = p[0] - x;
        const dy = p[1] - py;
        const d = Math.hypot(dx, dy);
        const margin = 64 + radii[k];
        if (d > 0 && d < margin) {
          p[0] += dx * (margin / d - 1);
          p[1] += dy * (margin / d - 1);
        }
      }
    }

    const samples = [];
    function record(x, y, radius, bed, basin) {
      samples.push([round(x), round(y), round(radius), round(bed, 5), round(basin / 10) * 10]);
    }
    const anchors = new Set([0]);
    for (let k = 0; k < last; k++) {
      const a = curve[Math.max(0, k - 1)];
      const b = curve[k];
      const c = curve[k + 1];
      const d = curve[Math.min(last, k + 2)];
      const sample = t => [catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t)];
      const subdivisions = Math.max(4, Math.ceil(distance(b, c) / 3));
      junctions.set(cells[k], b.slice());
      if (pins[k] || upstream.get(cells[k])?.length > 1) anchors.add(samples.length);
      const drop = elevation(cells[k]) - elevation(cells[k + 1]);
      const previousDrop = elevation(cells[Math.max(0, k - 1)]) - elevation(cells[k]);
      const nextDrop = elevation(cells[k + 1]) - elevation(cells[Math.min(last, k + 2)]);
      const ledge = drop >= 3 && drop > previousDrop && drop > nextDrop;
      for (let j = 0; j < subdivisions; j++) {
        const t = j / subdivisions;
        const [x, y] = sample(t);
        const bedT = ledge ? smooth(clamp((t - .26) / .48, 0, 1)) : t;
        record(x, y, mix(radii[k], radii[k + 1], t), mix(heights[k], heights[k + 1], bedT),
          mix(area[cells[k]], area[cells[k + 1]], t));
      }
    }
    record(...curve[last], radii[last], heights[last], area[outlet]);
    const line = [samples[0]];
    for (let k = 1; k < samples.length; k++) {
      const current = samples[k];
      if (distance(line.at(-1), current) > 24) line.push(samples[k - 1]);
      if (anchors.has(k) || k === samples.length - 1) line.push(current);
    }
    lines.push(line);
    for (let k = 0; k < last; k++) {
      for (const branch of (upstream.get(cells[k]) ?? []).slice(1)) trace(branch, cells[k], true);
    }
  }

  for (const tail of outlets.sort(largestFirst)) trace(tail, next(tail));
  return lines;
}

async function main() {
  const file = new URL("../public/tidefall/vast/rivers.gz", import.meta.url);
  const lines = traceRivers(await generate());
  const bytes = gzipSync(JSON.stringify(lines), { level: 9 });
  if (process.argv.includes("--check")) {
    if (!(await readFile(file)).equals(bytes)) throw new Error("Run node scripts/rivers.mjs to regenerate the rivers");
  } else {
    await writeFile(file, bytes);
  }
  console.log(`${lines.length} reaches, ${bytes.length} compressed bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
