// Packs the maps of a place painted whole. Usage: node scripts/whole.mjs <name>
// Reads art/tidefall/whole/<name>/{walk,foot,shade,water}.png (half the size of the painting), and writes
// <name>-map.webp   red and green: the line where a thing meets the ground, blue: sunlight on the ground
// <name>-walk.png   one grey value for every 6 px: 1 to walk on, 2 water, and the direction of the water above them
import sharp from "sharp";

const name = process.argv[2], from = `art/tidefall/whole/${name}/`, to = `public/tidefall/whole/${name}`;
const read = async map => sharp(from + map + ".png").removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
const [walk, foot, shade, water] = await Promise.all(["walk", "foot", "shade", "water"].map(read));
const { width: w, height: h } = walk.info, small = 3;
for (const m of [foot, shade, water]) if (m.info.width !== w || m.info.height !== h) throw Error("The maps differ in size");

const map = Buffer.alloc(w * h * 3);
for (let i = 0; i < w * h; i++) {
  map[i * 3] = foot.data[i * 3]; map[i * 3 + 1] = foot.data[i * 3 + 1]; map[i * 3 + 2] = shade.data[i * 3];
}
await sharp(map, { raw: { width: w, height: h, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(to + "-map.webp");

const cols = Math.ceil(w / small), rows = Math.ceil(h / small), grid = Buffer.alloc(cols * rows);
for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
  let feet = 0, wet = 0, u = 0, v = 0, n = 0;
  for (let b = 0; b < small; b++) for (let a = 0; a < small; a++) {
    const p = x * small + a, q = y * small + b;
    if (p >= w || q >= h) continue;
    const i = (q * w + p) * 3;
    n++;
    if (walk.data[i] > 127) feet++;
    if (water.data[i + 2] > 127) { wet++; u += water.data[i] - 128; v += water.data[i + 1] - 128; }
  }
  const way = wet ? Math.round(Math.atan2(v, u) / Math.PI * 8) & 15 : 0;
  grid[y * cols + x] = (feet * 2 > n ? 1 : 0) | (wet * 2 > n ? 2 : 0) | way << 4;
}
await sharp(grid, { raw: { width: cols, height: rows, channels: 1 } }).png({ compressionLevel: 9 }).toFile(to + "-walk.png");
console.log(name, `${w * 2} x ${h * 2}`, `grid ${cols} x ${rows}`);
