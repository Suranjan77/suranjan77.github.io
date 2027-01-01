import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const size = 1254;
const sourceRoot = new URL("./", import.meta.url);
const outputRoot = new URL("../../public/tidefall/vast/", import.meta.url);

// Crop bounds are measured on a 250-square contact sheet and converted to
// native pixels. Select only ground or open water, clear of scenery.
const materials = [
  ["meadow", [125, 151, 65], .90, .54, 8, [
    ["spring", 124, 56, 175, 119], ["spring", 104, 183, 156, 236], ["hills", 52, 50, 103, 96],
    ["hills", 139, 54, 190, 104], ["hills", 83, 182, 128, 241], ["trail", 63, 170, 106, 215],
  ]],
  ["flower meadow", [122, 145, 69], .96, .94, 8, [
    ["field", 3, 9, 103, 55], ["field", 5, 61, 85, 123], ["field", 32, 184, 124, 246],
    ["field", 132, 114, 193, 176], ["field", 95, 66, 154, 113], ["hills", 141, 128, 191, 190],
  ]],
  ["forest floor", [76, 85, 51], .65, .31, 6, [
    ["trail", 135, 2, 231, 75], ["spring", 55, 142, 164, 216], ["north", 2, 22, 69, 112], ["hills", 115, 178, 234, 248],
  ]],
  ["wet marsh", [97, 122, 78], .83, .70, 6, [
    ["marsh", 72, 2, 142, 242], ["tideland", 76, 40, 137, 249], ["shore", 93, 67, 152, 210],
  ]],
  ["shallow water", [55, 130, 126], .83, .84, 6, [
    ["stillwater", 0, 0, 250, 250], ["sunpath", 3, 6, 144, 245],
  ]],
  ["deep water", [32, 82, 91], .71, .81, 6, [
    ["stillwater", 0, 0, 250, 250], ["sunpath", 3, 6, 144, 245],
  ]],
  ["sand", [195, 163, 110], .68, .65, 4, [
    ["sand", 5, 4, 246, 246],
  ]],
  ["rock", [132, 132, 124], 1.04, .61, 4, [
    ["bedrock", 4, 4, 246, 247],
  ]],
  ["scree", [145, 135, 119], 1.12, .35, 6, [
    ["sand", 5, 4, 246, 246],
  ]],
  ["snow", [220, 227, 230], .69, .63, 4, [
    ["snow", 3, 3, 247, 247],
  ]],
  ["ploughed field", [135, 95, 63], .97, .72, 4, [
    ["plough", 3, 3, 247, 247],
  ]],
  ["road", [166, 140, 101], .43, .38, 5, [
    ["sand", 8, 4, 245, 246],
  ]],
];

// Each pair keeps the same brush scale, with a second pigment mix for
// light, exposure, or moisture differences across the map.
const alternateTones = [
  [142, 158, 70], [123, 144, 77], [77, 83, 55], [88, 115, 88],
  [62, 145, 136], [34, 78, 94], [205, 174, 123], [126, 128, 131],
  [153, 140, 120], [214, 225, 237], [121, 81, 60], [179, 151, 114],
];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const wrap = (value, limit) => (value + limit) % limit;
const pixel = (x, y, width) => (y * width + x) * 3;
const sourceImages = new Map();

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function loadSample([name, left, top, right, bottom], tone, contrast, colour, evenness) {
  if (!sourceImages.has(name)) {
    sourceImages.set(name, sharp(fileURLToPath(new URL(name + ".png", sourceRoot)))
      .toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  const { data, info } = await sourceImages.get(name);
  left = Math.round(left * info.width / 250);
  right = Math.round(right * info.width / 250);
  top = Math.round(top * info.height / 250);
  bottom = Math.round(bottom * info.height / 250);
  const width = right - left;
  const height = bottom - top;
  const crop = Buffer.alloc(width * height * 3);
  const mean = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    const start = pixel(left, top + y, info.width);
    const row = data.subarray(start, start + width * 3);
    row.copy(crop, y * width * 3);
    for (let i = 0; i < row.length; i++) mean[i % 3] += row[i];
  }
  for (let c = 0; c < 3; c++) mean[c] /= width * height;
  // Keep the painted grain and most of the mottling while levelling the
  // lighting carried by each sample. Broad lighting belongs to the map.
  const background = await sharp(crop, { raw: { width, height, channels: 3 } }).blur(29).raw().toBuffer();
  for (let i = 0; i < crop.length; i += 3) {
    const red = crop[i] - mean[0] - evenness * (background[i] - mean[0]);
    const green = crop[i + 1] - mean[1] - evenness * (background[i + 1] - mean[1]);
    const blue = crop[i + 2] - mean[2] - evenness * (background[i + 2] - mean[2]);
    const luma = red * .26 + green * .64 + blue * .1;
    const offsets = [red, green, blue];
    for (let c = 0; c < 3; c++) {
      crop[i + c] = clamp(Math.round(tone[c] + contrast * luma + colour * (offsets[c] - luma)), 0, 255);
    }
  }
  return { data: crop, width, height };
}

function difference(a, ai, b, bi) {
  return Math.abs(a[ai] - b[bi]) + Math.abs(a[ai + 1] - b[bi + 1]) + Math.abs(a[ai + 2] - b[bi + 2]);
}

function minimumCut(length, overlap, cost) {
  const back = new Int8Array(length * overlap);
  const seam = new Int16Array(length);
  let previous = new Float32Array(overlap);
  let next = new Float32Array(overlap);
  for (let i = 0; i < length; i++) {
    next.fill(Infinity);
    for (let j = 5; j < overlap - 5; j++) {
      let best = j;
      if (previous[j - 1] + 1 < previous[best]) best = j - 1;
      if (previous[j + 1] + 1 < previous[best]) best = j + 1;
      next[j] = previous[best] + cost(i, j) + Math.abs(best - j);
      back[i * overlap + j] = best - j;
    }
    [previous, next] = [next, previous];
  }
  let j = previous.indexOf(Math.min(...previous));
  for (let i = length - 1; i >= 0; i--) {
    seam[i] = j;
    j += back[i * overlap + j];
  }
  return seam;
}

function quilt(samples, count, random) {
  const stride = Math.ceil(size / count);
  const overlap = Math.floor(stride * .31);
  const patchSize = stride + overlap;
  const out = Buffer.alloc(size * size * 3);
  const used = [];

  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      const dx = column * stride;
      const dy = row * stride;
      const width = Math.min(stride, size - dx) + overlap;
      const height = Math.min(stride, size - dy) + overlap;
      const outIndex = (x, y) => pixel(wrap(dx + x, size), wrap(dy + y, size), size);
      // Last row and column overlap the first, giving the repeat the same
      // minimum-cost join as the interior. At the opening cut, restrict each
      // edge to pixels whose neighbours have already been painted.
      const edges = [];
      if (column > 0) edges.push({ end: false, vertical: true, length: height, scored: Math.min(height, size - dy) });
      if (row > 0) edges.push({ end: false, vertical: false, length: width, scored: Math.min(width, size - dx) });
      if (column === count - 1) edges.push({ end: true, vertical: true, length: height, scored: Math.min(height, size - dy) });
      if (row === count - 1) edges.push({ end: true, vertical: false, length: width, scored: width });
      function coordinates(edge, i, j) {
        if (edge.vertical) return [edge.end ? width - overlap + j : j, i];
        return [i, edge.end ? height - overlap + j : j];
      }

      let best;
      for (let attempt = 0; attempt < 32; attempt++) {
        const sample = samples[Math.floor(random() * samples.length)];
        const sx = Math.floor(random() * (sample.width - patchSize + 1));
        const sy = Math.floor(random() * (sample.height - patchSize + 1));
        const patchIndex = (x, y) => pixel(sx + x, sy + y, sample.width);
        let score = 0;
        for (const edge of edges) {
          for (let i = 0; i < edge.scored; i += 12) {
            for (let j = 5; j < overlap - 5; j += 9) {
              const [x, y] = coordinates(edge, i, j);
              score += difference(out, outIndex(x, y), sample.data, patchIndex(x, y));
            }
          }
        }
        // Prefer unused brushwork among similarly compatible candidates.
        const repeat = used.filter(p => p.sample === sample && Math.abs(p.sx - sx) < stride * .50 && Math.abs(p.sy - sy) < stride * .50).length;
        score = score * (1 + repeat * .26) + repeat * 1000;
        if (!best || score < best.score) best = { sample, sx, sy, patchIndex, score };
      }
      used.push(best);

      const cuts = edges.map(edge => minimumCut(edge.length, overlap, (i, j) => {
        const [x, y] = coordinates(edge, Math.min(i, edge.scored - 1), j);
        return difference(out, outIndex(x, y), best.sample.data, best.patchIndex(x, y));
      }));
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let alpha = 1;
          for (const [i, edge] of edges.entries()) {
            const lengthwise = edge.vertical ? y : x;
            const across = edge.vertical ? x : y;
            const origin = edge.vertical ? width : height;
            const delta = edge.end ? origin - overlap + cuts[i][lengthwise] - across : across - cuts[i][lengthwise];
            alpha = Math.min(alpha, clamp((delta + 4) / 8, 0, 1));
          }
          const dest = outIndex(x, y);
          const src = best.patchIndex(x, y);
          for (let c = 0; c < 3; c++) {
            out[dest + c] = Math.round(alpha * best.sample.data[src + c] + (1 - alpha) * out[dest + c]);
          }
        }
      }
    }
  }
  return out;
}

async function writeMaterial(id) {
  const variant = id >= materials.length;
  const index = id % materials.length;
  const [label, base, contrast, colour, count, areas] = materials[index];
  const target = variant ? alternateTones[index] : base;
  const sampleSize = Math.ceil(size / count) + Math.floor(Math.ceil(size / count) * .31);
  const evenness = [0.57, 0.52, 0.67, 0.56, 0.31, 0.67, 0.61, 0.33, 0.62, 0.40, 0.38, 0.79][index];
  const samples = (await Promise.all(areas.map(area => loadSample(area, target, contrast, colour, evenness))))
    .filter(sample => sample.width >= sampleSize && sample.height >= sampleSize);
  if (!samples.length) throw new Error("No crop is big enough for " + label);
  const data = quilt(samples, count, randomSequence(910 + id * 741));
  // The prefilter softens only subpixel grain. Include opposite edges in
  // its neighbourhood so it cannot introduce a seam of its own.
  const padding = 4;
  const paddedWidth = size + 2 * padding;
  const padded = Buffer.alloc(paddedWidth * paddedWidth * 3);
  for (let y = 0; y < paddedWidth; y++) {
    const row = wrap(y - padding, size);
    const start = pixel(0, row, size);
    const end = start + size * 3;
    data.copy(padded, pixel(0, y, paddedWidth), end - padding * 3, end);
    data.copy(padded, pixel(padding, y, paddedWidth), start, end);
    data.copy(padded, pixel(size + padding, y, paddedWidth), start, start + padding * 3);
  }
  const filtered = await sharp(padded, { raw: { width: paddedWidth, height: paddedWidth, channels: 3 } })
    .blur(.85).raw().toBuffer();
  const image = sharp(filtered, { raw: { width: paddedWidth, height: paddedWidth, channels: 3 } })
    .extract({ left: padding, top: padding, width: size, height: size });
  const budget = index === 0 ? 220_000 : 245_000;
  let quality = 82;
  let result;
  do {
    result = await image.clone().webp({ quality, effort: 5 }).toBuffer();
    quality -= 4;
  } while (result.length > budget && quality >= 18);
  if (result.length > budget) throw new Error("Texture exceeds its budget: " + label + " " + result.length);
  await writeFile(new URL(id + ".webp", outputRoot), result);
  console.log(id, label, result.length);
}

async function writePreview(file) {
  const items = [];
  const side = 190;
  const labelHeight = 20;
  for (let id = 0; id < 24; id++) {
    const filename = new URL(id + ".webp", outputRoot);
    const material = await sharp(await readFile(filename)).resize(side, side).png().toBuffer();
    const label = Buffer.from('<svg width="' + side + '" height="' + labelHeight + '"><text x="6" y="14" font-family="sans-serif" font-size="12" fill="#fff">' + id + ' ' + materials[id % 12][0] + '</text></svg>');
    const top = Math.floor(id / 6) * (side + labelHeight);
    const left = id % 6 * side;
    items.push({ input: material, left, top }, { input: label, left, top: top + side });
  }
  await mkdir(dirname(file), { recursive: true });
  await sharp({ create: { width: side * 6, height: (side + labelHeight) * 4, channels: 3, background: "#252521" } })
    .composite(items).jpeg({ quality: 94 }).toFile(file);
}

async function writeAtlas() {
  const side = 192;
  const cells = await Promise.all(materials.map(async (_, id) => ({
    input: await sharp(await readFile(new URL(id + ".webp", outputRoot))).resize(side, side).png().toBuffer(),
    left: id % 4 * side,
    top: Math.floor(id / 4) * side,
  })));
  const atlas = await sharp({ create: { width: side * 4, height: side * 3, channels: 3, background: "#252521" } })
    .composite(cells).webp({ quality: 73, effort: 5 }).toBuffer();
  await writeFile(new URL("preview.webp", outputRoot), atlas);
}

const args = process.argv.slice(2);
const preview = args.find(arg => arg.startsWith("--preview="))?.slice(10);
const ids = args.filter(arg => /^[0-9]+$/.test(arg)).map(Number);
await mkdir(outputRoot, { recursive: true });
for (const id of ids.length ? ids : [0, 4, 5, 11, 12, 16, 17, 23, 1, 2, 3, 6, 7, 8, 9, 10, 13, 14, 15, 18, 19, 20, 21, 22]) {
  if (id >= materials.length * 2) throw new Error("Unknown material " + id);
  await writeMaterial(id);
}
await writeAtlas();
if (preview) await writePreview(resolve(preview));
