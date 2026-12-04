import { angleBetween, cosine, dot, norm, project, type Vec2 } from "@/viz/kit/math/vec";

export interface PairAnalysis {
  dot: number;
  normA: number;
  normB: number;
  /** NaN when either vector is zero. */
  cosine: number;
  /** Unsigned angle in degrees, 0..180. NaN when either vector is zero. */
  angleDeg: number;
  /** Signed angle from b to a, radians (for drawing the arc). */
  signedAngle: number;
  /** Projection of a onto the line through b. */
  projection: Vec2;
  /** Signed length of that projection along b. */
  shadow: number;
}

export function analysePair(a: Vec2, b: Vec2): PairAnalysis {
  const normA = norm(a);
  const normB = norm(b);
  const c = cosine(a, b);
  const zero = normA === 0 || normB === 0;
  return {
    dot: dot(a, b),
    normA,
    normB,
    cosine: c,
    angleDeg: zero ? NaN : (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI,
    signedAngle: zero ? 0 : angleBetween(b, a),
    projection: project(a, b),
    shadow: normB === 0 ? 0 : dot(a, b) / normB,
  };
}

export interface Word {
  word: string;
  vector: Vec2;
}

/**
 * Hand-placed toy embeddings: animals point one way, vehicles another, fruit
 * a third, with near-synonyms close in angle. Real embeddings have hundreds
 * of dimensions and are learned; the geometry of the ranking is the same.
 */
export const words: readonly Word[] = [
  { word: "cat", vector: [1.6, 0.55] },
  { word: "kitten", vector: [1.15, 0.5] },
  { word: "dog", vector: [1.7, -0.1] },
  { word: "puppy", vector: [1.2, -0.05] },
  { word: "car", vector: [-0.55, 1.75] },
  { word: "truck", vector: [-0.95, 1.65] },
  { word: "bicycle", vector: [-0.2, 1.3] },
  { word: "apple", vector: [-0.4, -1.6] },
  { word: "banana", vector: [-0.95, -1.35] },
  { word: "cherry", vector: [-0.1, -1.2] },
];

export interface Ranked extends Word {
  cosine: number;
  dot: number;
}

/** Words ranked by cosine similarity to a query vector, most similar first. */
export function rankBySimilarity(query: Vec2, vocabulary: readonly Word[] = words): Ranked[] {
  return vocabulary
    .map((w) => ({ ...w, cosine: cosine(query, w.vector), dot: dot(query, w.vector) }))
    .filter((w) => Number.isFinite(w.cosine))
    .sort((x, y) => y.cosine - x.cosine);
}
