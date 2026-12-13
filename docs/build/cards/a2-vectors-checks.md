# Card A2: the vectors-and-dot-product checks — six sundial and ledger gates

Owner: qwen. Depends on: A1.

## Goal

Replace A1's `checks.ts` and `checks.test.ts` stubs with the real step-start table (`START`) and six gates (`checkMet`) for the sundial and word-rose (`docs/lessons/linear-algebra.md` lines 74–96). Explicitly deletes `restsOn` and every test that pinned it — this lesson no longer uses the old pull-ruler stations.

## Read

- `docs/lessons/linear-algebra.md` lines 60–96 — Control and Steps 1–6.
- `docs/build/cards/a1-vectors-model.md` — `ANGLE_START`, `ANGLE_BEHIND`, `LEN_START`, `LEN_UNIT`, `LEN_DOUBLE`, `QUERY_START`, `ROD`, `analysePair`, `leaderByCosine`, `leaderByDot`, `polar`, `queryAtAngle`.
- `src/viz/linear-algebra/vectors-and-dot-product/model.ts` — pure model exports.

## Files

- Modify: `src/viz/linear-algebra/vectors-and-dot-product/checks.ts` (replace stub; no `restsOn`)
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/checks.test.ts` (replace stub; no `restsOn` tests)

## Interface

Pure: imports only from `./model`. No DOM, no engine, no React. **Does NOT export `restsOn`.**

```ts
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
```

## Tests (copy exactly)

Replace `src/viz/linear-algebra/vectors-and-dot-product/checks.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { START, checkMet, noteLeader, type CheckInputs, type Seen } from "./checks";
import * as checksModule from "./checks";

const empty: Seen = { rodMoved: false, leaders: ["chord"], toggledDirection: false };
const at = (step: number, over: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  controls: { ...START[Math.max(0, Math.min(step, START.length - 1))] },
  settled: true,
  seen: empty,
  ...over,
});

describe("START and legacy removal", () => {
  it("defines six step starts and drops restsOn", () => {
    expect(START).toHaveLength(6);
    expect(START[0]).toEqual({ angleDeg: 30, len: 1.8, queryDeg: 120, mode: "reach" });
    expect(START[2].angleDeg).toBeGreaterThan(90);
    expect(START[3].len).toBe(1);
    expect("restsOn" in checksModule).toBe(false);
  });
});

describe("checkMet — six sundial and ledger gates", () => {
  it("step 1 (Two arrows): met once rod a has moved and settled", () => {
    expect(checkMet(at(0))).toBe(false);
    expect(checkMet(at(0, { seen: { ...empty, rodMoved: true }, settled: false }))).toBe(false);
    expect(checkMet(at(0, { seen: { ...empty, rodMoved: true } }))).toBe(true);
  });

  it("step 2 (Edge on): met when a casts no shadow near 90°", () => {
    expect(checkMet(at(1))).toBe(false);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 90 } }))).toBe(true);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 92 } }))).toBe(true);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 95 } }))).toBe(false);
    expect(checkMet(at(1, { controls: { ...START[1], angleDeg: 90 }, settled: false }))).toBe(false);
  });

  it("step 3 (Behind): met after moving rod a into negative dot product", () => {
    expect(checkMet(at(2))).toBe(false); // arrival state without hand movement
    expect(checkMet(at(2, { seen: { ...empty, rodMoved: true } }))).toBe(true);
    expect(checkMet(at(2, { controls: { ...START[2], angleDeg: 60 }, seen: { ...empty, rodMoved: true } }))).toBe(false);
  });

  it("step 4 (Twice as long): met when doubled near 30° without changing cos", () => {
    expect(checkMet(at(3))).toBe(false);
    expect(checkMet(at(3, { controls: { ...START[3], len: 2.0, angleDeg: 30 } }))).toBe(true);
    expect(checkMet(at(3, { controls: { ...START[3], len: 1.5, angleDeg: 30 } }))).toBe(false);
    expect(checkMet(at(3, { controls: { ...START[3], len: 2.0, angleDeg: 60 } }))).toBe(false);
  });

  it("step 5 (The words): met when two distinct leaders have been seen", () => {
    expect(checkMet(at(4))).toBe(false);
    expect(checkMet(at(4, { seen: { ...empty, leaders: ["chord", "arch"] } }))).toBe(true);
  });

  it("step 6 (Cosine): met in direction mode where reach and direction leaders disagree", () => {
    expect(checkMet(at(5))).toBe(false);
    // At 120° both agree on chord, so toggling alone does not pass:
    expect(checkMet(at(5, { controls: { ...START[5], mode: "direction" }, seen: { ...empty, toggledDirection: true } }))).toBe(false);
    // At 100° reach leads with arch and direction leads with line:
    expect(checkMet(at(5, { controls: { ...START[5], queryDeg: 100, mode: "direction" }, seen: { ...empty, toggledDirection: true } }))).toBe(true);
    // Back in reach mode at 100° does not pass:
    expect(checkMet(at(5, { controls: { ...START[5], queryDeg: 100, mode: "reach" }, seen: { ...empty, toggledDirection: true } }))).toBe(false);
  });

  it("returns false for out-of-range steps", () => {
    expect(checkMet(at(-1))).toBe(false);
    expect(checkMet(at(6))).toBe(false);
  });
});

describe("noteLeader", () => {
  it("keeps each leader once", () => {
    expect(noteLeader(["chord"], "chord")).toEqual(["chord"]);
    expect(noteLeader(["chord"], "arch")).toEqual(["chord", "arch"]);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the test file above and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/checks.test.ts` (red).
2. Replace `checks.ts` with the implementation above and re-run (green).
3. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): add six sundial and ledger checks, drop restsOn
