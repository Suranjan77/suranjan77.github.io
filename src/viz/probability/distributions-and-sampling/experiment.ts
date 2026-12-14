import { createRng } from "@/viz/kit/math/rng";

export interface SampleLaw {
  end: number;
  support: readonly (readonly [number, number])[];
  cdf: (x: number) => number;
  density: (x: number) => number;
  inverse: (u: number) => number;
}

const unit = (x: number) => Math.min(1, Math.max(0, x));
export const sampleLaws: readonly SampleLaw[] = [
  { end: 1, support: [[0, 1]], cdf: (x) => unit(x) ** 2, density: (x) => x >= 0 && x <= 1 ? 2 * x : 0, inverse: Math.sqrt },
  { end: 1, support: [[0, 1]], cdf: unit, density: (x) => x >= 0 && x <= 1 ? 1 : 0, inverse: (u) => u },
  { end: 3, support: [[0, 1], [2, 3]], cdf: (x) => (unit(x) + unit(x - 2)) / 2, density: (x) => (x >= 0 && x <= 1) || (x >= 2 && x <= 3) ? 0.5 : 0, inverse: (u) => u <= 0.5 ? 2 * u : 1 + 2 * u },
];

export function batchBins(law: SampleLaw, count: number, seed = 17) {
  const width = 1 / 12;
  const bins = Array.from({ length: law.end * 12 }, () => 0);
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const x = law.inverse(rng.next());
    const edge = law.support.some(([, high]) => x === high);
    const index = edge ? Math.ceil(x / width) - 1 : Math.floor(x / width);
    bins[index]++;
  }
  return { bins, width };
}
