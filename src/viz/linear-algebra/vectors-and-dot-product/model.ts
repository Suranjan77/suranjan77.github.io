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

// ---------- Plate XX: the pull's six states ----------

export const STATIONS = 6;
/** The rod b in states I-IV: horizontal, two units long. */
export const ROD: Vec2 = [2, 0];
export const DEG = Math.PI / 180;
/** The swing of a: I at 30 degrees, II edge on at 90, III behind at 140, IV back at 30. */
export const ANGLE_I = 30;
export const ANGLE_II = 90;
export const ANGLE_III = 140;
export const LEN_SHORT = 1.8;
export const LEN_LONG = 3.6;
/** Where the swing back from III turns into the growth of a: the first 60 percent is the angle, the rest the length. */
const TURN_SPLIT = 0.6;
/** The query of V and VI: fixed length, turned in 15 degree steps. */
export const QUERY_LEN = 1.5;
export const QUERY_STEP = 15;
export const QUERY_START = 135;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export type Mode = "arrow" | "words" | "cosine";

/** The station nearest to the pull's value (0..1). */
export const stationOf = (p: number) => Math.round(clamp01(p) * (STATIONS - 1));

/** Which figure the pull shows: the arrow and its shadow (I-IV), the words by dot product (V), by cosine (VI). */
export const modeOf = (p: number): Mode => {
  const s = stationOf(p);
  return s <= 3 ? "arrow" : s === 4 ? "words" : "cosine";
};

/** a's angle (degrees) and length along the pull, in states I-IV. The pull holds at IV until the figure changes. */
export function arrowAt(p: number): { angle: number; len: number } {
  const s = clamp01(p) * (STATIONS - 1);
  if (s <= 1) return { angle: lerp(ANGLE_I, ANGLE_II, ease(s)), len: LEN_SHORT };
  if (s <= 2) return { angle: lerp(ANGLE_II, ANGLE_III, ease(s - 1)), len: LEN_SHORT };
  if (s <= 3) {
    const u = s - 2;
    return { angle: lerp(ANGLE_III, ANGLE_I, ease(clamp01(u / TURN_SPLIT))), len: lerp(LEN_SHORT, LEN_LONG, ease(clamp01((u - TURN_SPLIT) / (1 - TURN_SPLIT)))) };
  }
  return { angle: ANGLE_I, len: LEN_LONG };
}

export const polar = (angleDeg: number, len: number): Vec2 => [len * Math.cos(angleDeg * DEG), len * Math.sin(angleDeg * DEG)];

/** The query vector after `turns` steps of 15 degrees from the start. */
export const queryAt = (turns: number): Vec2 => polar(QUERY_START + turns * QUERY_STEP, QUERY_LEN);

export function rankByDot(query: Vec2, vocabulary: readonly Word[] = words): Ranked[] {
  return vocabulary
    .map((w) => ({ ...w, cosine: cosine(query, w.vector), dot: dot(query, w.vector) }))
    .filter((w) => Number.isFinite(w.cosine))
    .sort((x, y) => y.dot - x.dot);
}

/** The ledger's leader at V (by dot product) and at VI (by cosine). */
export const leaderByDot = (query: Vec2): string => rankByDot(query)[0].word;
export const leaderByCosine = (query: Vec2): string => rankBySimilarity(query)[0].word;
