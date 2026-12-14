import { facade, svd, reconstruct, addLayer, storage, truncationError, type Image } from "./model";

export const size = 32;
export const motifs = ["Facade", "Checks", "Grain"];

export function source(motif: number): Image {
  if (!motif) return facade(size, size);
  let seed = 372;
  const data = Float64Array.from({ length: size ** 2 }, (_, index) => {
    if (motif === 1) return ((index >> 7) + ((index % size) >> 2)) % 2;
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  return { data, rows: size, cols: size };
}

export function decompose(motif: number) {
  const original = source(motif);
  return { original, factors: svd(original) };
}

export function inspect({ original, factors }: ReturnType<typeof decompose>, k: number) {
  const before = reconstruct(factors, Math.max(k - 1, 0));
  const delta = new Float64Array(size ** 2);
  if (k) addLayer(factors, k - 1, delta);
  const image = before.map((v, i) => v + delta[i]);
  const residual = original.data.map((v, i) => v - image[i]);
  return { before, delta, image, residual, cost: storage(size, size, k), error: truncationError(factors, k) ** 2 };
}
