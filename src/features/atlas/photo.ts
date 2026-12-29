/** An eight by eight picture of a house, small enough to show every pixel. */
export const photo = ["bbbbbbbb", "bssbbrbb", "bssbrrrb", "bbbrrrrr", "bbbwwwww", "gbbwdwhw", "ggbwdwww", "gggggggg"];

const light: Record<string, number> = { b: .72, s: .8, r: .36, w: .97, d: .24, h: .7, g: .47 };
export const pixels = photo.map(row => [...row].map(c => light[c]));

/** The strongest single layer (a column times a row), found by repeating the same multiplication. */
export function strongest(m: readonly (readonly number[])[]) {
  let row = m[0].map((_, i) => 1 + i / 10);
  let column: number[] = [];
  for (let n = 0; n < 200; n++) {
    column = m.map(line => line.reduce((sum, v, i) => sum + v * row[i], 0));
    row = row.map((_, i) => m.reduce((sum, line, k) => sum + line[i] * column[k], 0));
    const size = Math.hypot(...row);
    row = row.map(v => v / size);
  }
  column = m.map(line => line.reduce((sum, v, i) => sum + v * row[i], 0));
  return column.map(c => row.map(r => c * r));
}
const first = strongest(pixels);
export const layers = [first, strongest(pixels.map((line, y) => line.map((v, x) => v - first[y][x])))];

/** True where a pixel differs clearly from the one to its right or below. */
export const edgeMap = pixels.map((line, y) => line.map((v, x) =>
  Math.abs(v - (line[x + 1] ?? v)) > .2 || Math.abs(v - (pixels[y + 1]?.[x] ?? v)) > .2));
