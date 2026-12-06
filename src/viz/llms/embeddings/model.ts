/**
 * Curated 3D semantic word embeddings with cosine similarity and classic
 * vector-arithmetic analogies (king − man + woman ≈ queen).
 */
export interface WordVec {
  word: string;
  group: "royalty" | "animals" | "cities";
  v: [number, number, number];
}

export const VOCAB: readonly WordVec[] = [
  { word: "king", group: "royalty", v: [1.6, 1.3, 0.8] },
  { word: "queen", group: "royalty", v: [1.6, -1.1, 0.8] },
  { word: "man", group: "royalty", v: [-0.2, 1.3, 0.5] },
  { word: "woman", group: "royalty", v: [-0.2, -1.1, 0.5] },
  { word: "prince", group: "royalty", v: [1.2, 1.1, 0.2] },
  { word: "princess", group: "royalty", v: [1.2, -0.9, 0.2] },
  { word: "cat", group: "animals", v: [-1.7, -0.4, -0.8] },
  { word: "dog", group: "animals", v: [-1.5, 0.1, -0.9] },
  { word: "wolf", group: "animals", v: [-1.9, 0.5, -1.1] },
  { word: "lion", group: "animals", v: [-1.2, 0.6, -1.0] },
  { word: "paris", group: "cities", v: [0.3, -0.2, -1.5] },
  { word: "france", group: "cities", v: [0.9, -0.2, -1.6] },
  { word: "tokyo", group: "cities", v: [0.2, -0.9, -1.4] },
  { word: "japan", group: "cities", v: [0.8, -0.9, -1.5] },
];

export function cosineSim(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const na = Math.hypot(a[0], a[1], a[2]);
  const nb = Math.hypot(b[0], b[1], b[2]);
  return na > 0 && nb > 0 ? dot / (na * nb) : 0;
}

export function nearestWords(target: readonly [number, number, number], exclude: readonly string[] = []): { word: string; sim: number }[] {
  return VOCAB
    .filter((w) => !exclude.includes(w.word))
    .map((w) => ({ word: w.word, sim: cosineSim(target, w.v) }))
    .sort((a, b) => b.sim - a.sim);
}

export function analogy(a: string, b: string, c: string): { target: [number, number, number]; best: string; sim: number } {
  const va = VOCAB.find((w) => w.word === a)!.v;
  const vb = VOCAB.find((w) => w.word === b)!.v;
  const vc = VOCAB.find((w) => w.word === c)!.v;
  const target: [number, number, number] = [va[0] - vb[0] + vc[0], va[1] - vb[1] + vc[1], va[2] - vb[2] + vc[2]];
  const top = nearestWords(target, [a, b, c])[0];
  return { target, best: top.word, sim: top.sim };
}
