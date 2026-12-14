import { createRng } from "@/viz/kit/math/rng";

export const maxRows = 128;
export const maxDraws = 64;
const rng = createRng(441);
const uniforms = Array.from({ length: maxRows }, () =>
  Array.from({ length: maxDraws }, () => Math.max(2 ** -33, rng.next())),
);

export function observation(row: number, draw: number, cauchy: boolean) {
  const u = uniforms[row][draw];
  return cauchy ? Math.tan(Math.PI * (u - 0.5)) : -Math.log1p(-u);
}

function prefix(cauchy: boolean) {
  return uniforms.map((row, index) => {
    const sums = [0];
    row.forEach((_, draw) => sums.push(sums[draw] + observation(index, draw, cauchy)));
    return sums;
  });
}

const sums = [prefix(false), prefix(true)];
export const rowMean = (row: number, count: number, cauchy: boolean) => sums[cauchy ? 1 : 0][row][count] / count;
export const meanSd = (count: number) => 1 / Math.sqrt(count);

export function meanHistogram(means: readonly number[], lo: number, hi: number, size: number) {
  const bins = Array.from({ length: size }, () => 0);
  let below = 0;
  let above = 0;
  for (const value of means) {
    if (value < lo) below++;
    else if (value > hi) above++;
    else bins[Math.min(size - 1, Math.floor((value - lo) / (hi - lo) * size))]++;
  }
  return { bins, below, above };
}
