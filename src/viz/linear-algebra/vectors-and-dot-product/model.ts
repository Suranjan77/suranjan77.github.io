import { angleBetween, cosine, dot, norm, project, type Vec2 } from "@/viz/kit/math/vec";

/** The fixed east-west rod b on the sundial. */
export const ROD: Vec2 = [2, 0];
export const DEG = Math.PI / 180;

export const ANGLE_START = 30;
export const ANGLE_RIGHT = 90;
export const ANGLE_BEHIND = 115;

/** Starting length of rod a (1.8 * 2 * cos 30° ≈ 3.12). */
export const LEN_START = 1.8;
export const LEN_UNIT = 1;
export const LEN_DOUBLE = 2;
export const LEN_MAX = 2.2;

export const QUERY_LEN = 1.5;
export const QUERY_START = 120;
export const QUERY_STEP = 5;

export function polar(angleDeg: number, len: number): Vec2 {
  const rad = angleDeg * DEG;
  return [len * Math.cos(rad), len * Math.sin(rad)];
}

export interface PairAnalysis {
  dot: number;
  normA: number;
  normB: number;
  /** NaN when either vector is zero. */
  cosine: number;
  /** Unsigned angle in degrees, 0..180. NaN when either vector is zero. */
  angleDeg: number;
  /** Signed angle from b to a, radians. */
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
 * Hand-placed toy mason's words radiating from the brass rose.
 * Real embeddings have hundreds of dimensions and are learned; the geometry
 * of dot-product and cosine ranking is the same.
 */
export const words: readonly Word[] = [
  { word: "stone", vector: [1.65, 0.45] },
  { word: "mortar", vector: [1.05, 0.42] },
  { word: "course", vector: [1.55, -0.25] },
  { word: "joint", vector: [1.0, -0.3] },
  { word: "arch", vector: [-0.45, 1.65] },
  { word: "chord", vector: [-0.85, 1.5] },
  { word: "line", vector: [-0.15, 1.15] },
  { word: "plumb", vector: [-0.4, -1.6] },
  { word: "level", vector: [-1.05, -1.25] },
  { word: "square", vector: [-0.12, -1.08] },
];

export interface Ranked extends Word {
  cosine: number;
  dot: number;
}

/** Words ranked by dot product with a query vector, highest first. */
export function rankByDot(query: Vec2, vocabulary: readonly Word[] = words): Ranked[] {
  return vocabulary
    .map((w) => ({ ...w, cosine: cosine(query, w.vector), dot: dot(query, w.vector) }))
    .sort((x, y) => y.dot - x.dot);
}

/** Words ranked by cosine similarity to a query vector, most similar first. */
export function rankBySimilarity(query: Vec2, vocabulary: readonly Word[] = words): Ranked[] {
  return vocabulary
    .map((w) => ({ ...w, cosine: cosine(query, w.vector), dot: dot(query, w.vector) }))
    .filter((w) => Number.isFinite(w.cosine))
    .sort((x, y) => y.cosine - x.cosine);
}

export function leaderByDot(query: Vec2): string {
  return rankByDot(query)[0]?.word ?? "";
}

export function leaderByCosine(query: Vec2): string {
  return rankBySimilarity(query)[0]?.word ?? "";
}

export function queryAtAngle(angleDeg: number): Vec2 {
  return polar(angleDeg, QUERY_LEN);
}
