import {
  ANGLE_BEHIND,
  ANGLE_START,
  LEN_DOUBLE,
  LEN_START,
  LEN_UNIT,
  QUERY_START,
  ROD,
  analysePair,
  leaderByCosine,
  leaderByDot,
  polar,
  queryAtAngle,
} from "./model";

export type RankMode = "reach" | "direction";

export interface StepStart {
  angleDeg: number;
  len: number;
  queryDeg: number;
  mode: RankMode;
}

/** Starting state for each of the six steps (0-based). */
export const START: readonly StepStart[] = [
  { angleDeg: ANGLE_START, len: LEN_START, queryDeg: QUERY_START, mode: "reach" }, // 1. Two arrows (dot = 3.12)
  { angleDeg: ANGLE_START, len: LEN_START, queryDeg: QUERY_START, mode: "reach" }, // 2. Edge on
  { angleDeg: ANGLE_BEHIND, len: LEN_START, queryDeg: QUERY_START, mode: "reach" }, // 3. Behind (just past 90°)
  { angleDeg: ANGLE_START, len: LEN_UNIT, queryDeg: QUERY_START, mode: "reach" }, // 4. Twice as long (unit length)
  { angleDeg: ANGLE_START, len: LEN_START, queryDeg: QUERY_START, mode: "reach" }, // 5. The words (by reach)
  { angleDeg: ANGLE_START, len: LEN_START, queryDeg: QUERY_START, mode: "reach" }, // 6. Cosine (toggle available)
];

/** |cos θ| below this counts as casting no shadow (≈ 87.7°..92.3°). */
export const EDGE_COS = 0.04;
/** Step 4: a must reach at least 1.95 (doubled from 1.0) while keeping |cos − cos 30°| ≤ ANGLE_COS_TOL. */
export const DOUBLED_MIN = LEN_DOUBLE - 0.05;
export const ANGLE_COS_TOL = 0.04;

export interface Seen {
  /** Reader dragged or moved rod a on this step. */
  rodMoved: boolean;
  /** Distinct reach leaders observed on this step. */
  leaders: readonly string[];
  /** Reader flipped the toggle to "by direction". */
  toggledDirection: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { angleDeg: number; len: number; queryDeg: number; mode: RankMode };
  settled: boolean;
  seen: Seen;
}

/** Remember a leader without repeats. */
export function noteLeader(seen: readonly string[], leader: string): readonly string[] {
  return seen.includes(leader) ? seen : [...seen, leader];
}

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= START.length) return false;
  if (!i.settled) return false;
  const pair = analysePair(polar(i.controls.angleDeg, i.controls.len), ROD);
  switch (i.step) {
    case 0:
      // Step 1 (Two arrows): settled after moving rod a to see panel and strip move together.
      return i.seen.rodMoved;
    case 1:
      // Step 2 (Edge on): swing a until it casts no shadow on b (near 90°).
      return Math.abs(pair.cosine) <= EDGE_COS;
    case 2:
      // Step 3 (Behind): rod a moved and rests past 90° where dot < 0.
      return i.seen.rodMoved && pair.dot < 0;
    case 3: {
      // Step 4 (Twice as long): double a from unit length while keeping the angle near 30°.
      const cos30 = Math.cos((ANGLE_START * Math.PI) / 180);
      return i.controls.len >= DOUBLED_MIN && Math.abs(pair.cosine - cos30) <= ANGLE_COS_TOL;
    }
    case 4:
      // Step 5 (The words): turn the query until at least two different reach leaders appear.
      return new Set(i.seen.leaders).size >= 2;
    case 5: {
      // Step 6 (Cosine): switched to direction mode at a query where reach and direction leaders differ.
      const q = queryAtAngle(i.controls.queryDeg);
      return i.controls.mode === "direction" && i.seen.toggledDirection && leaderByDot(q) !== leaderByCosine(q);
    }
    default:
      return false;
  }
}
