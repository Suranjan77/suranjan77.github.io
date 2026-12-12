# Card P61: Entropy — checks.ts, the four step gates

Owner: qwen. Depends on: P60.

## Goal

Replace P60's stub `checks.ts` and `checks.test.ts` with the real gates: `START`, the
arrival shares of each of the four steps, and `checkMet`, one rule per step reading a
counted fact — a belief sack moved, both extremes of the truth row reached, the gap
shut by the pour and reopened by a nudge, the truth certain. There is no `restsOn`
anywhere: the old geometry checks are gone for good and nothing reintroduces them.

## Read

- `docs/lessons/probability.md` lines 337–363 (the four steps, each ending in its
  Check line — the gates mirror those lines one for one; plus Honesty: floor 0.001,
  bits not nats).
- `src/content/curriculum/lessons/probability.ts` lines 282–303 (the four step
  challenges the gates report on).
- `src/viz/probability/entropy-cross-entropy-kl/checks.ts` (P60's placeholder stub
  this card completes).

## Files

- Modify: `src/viz/probability/entropy-cross-entropy-kl/checks.ts`
- Modify: `src/viz/probability/entropy-cross-entropy-kl/checks.test.ts`

## Interface

`checks.ts` stays pure: no imports, no canvas, no engine. The scene (P63 onward) feeds
`checkMet` the two rows, the settled flag and the latched facts it saw, and reports the
boolean to `host.report`. The whole new file, in full:

```ts
/* The four gates. Pure: the scene feeds them the two rows, the settled flag and the
   facts it latched; each step answers with one counted fact. */

/** Which sacks stand where when a step begins. */
export interface StepStart {
  /** Truth shares on arrival — the floor row. */
  p: readonly number[];
  /** Belief shares on arrival — the mezzanine row. */
  q: readonly number[];
}

const DEFAULT_P: readonly number[] = [0.45, 0.25, 0.2, 0.07, 0.03];
/** Step 1's lopsided guess: its slates read 1 · 2 · 3 · 4 · 4 bits. */
const LOPSIDED_Q: readonly number[] = [0.5, 0.25, 0.125, 0.0625, 0.0625];
/** Step 4 doubts the brim-full wheat: its slate reads 4 bits, the paid slat 4, perplexity 16. */
const DOUBTFUL_Q: readonly number[] = [0.0625, 0.5, 0.25, 0.125, 0.0625];

export const START: readonly StepStart[] = [
  { p: DEFAULT_P, q: LOPSIDED_Q },           // 1. Surprise is measured in bits
  { p: DEFAULT_P, q: LOPSIDED_Q },           // 2. Entropy is the unavoidable part
  { p: DEFAULT_P, q: LOPSIDED_Q },           // 3. KL — walls appear from this step on
  { p: [1, 0, 0, 0, 0], q: DOUBTFUL_Q },     // 4. This is the training loss — wheat to the brim
];

/** Facts the scene latches during a step and hands to checkMet; reset on every arrival. */
export interface Seen {
  /** A belief sack has been dragged (step 1's moved sack, its slate under it). */
  qMoved: boolean;
  /** The truth row has been level: every share within UNIFORM_EPS of a fifth. */
  pUniform: boolean;
  /** The truth row has been one crop: some share at SINGLE_EPS or above. */
  pSingle: boolean;
  /** The two rows have matched exactly — the wheel's pour — and the gap read 0. */
  gapShut: boolean;
  /** After the shut, a nudge reopened the gap by REOPEN_EPS bits or more. */
  gapReopened: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[] };
  settled: boolean;
  seen: Seen;
}

/** Latch thresholds — the scene (P63) applies them, checkMet never sees them. */
export const UNIFORM_EPS = 0.01;   // every share within this of a fifth → pUniform
export const SINGLE_EPS = 0.99;    // a share at or above this → pSingle
export const SHUT_EPS = 1e-9;      // kl at or below this → gapShut (the pour is exact)
export const REOPEN_EPS = 0.05;    // kl at or above this after a shut → gapReopened

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      return i.settled && i.seen.qMoved;
    case 1:
      return i.settled && i.seen.pUniform && i.seen.pSingle;
    case 2:
      return i.settled && i.seen.gapShut && i.seen.gapReopened;
    case 3:
      return i.settled && Math.max(...i.controls.p) >= SINGLE_EPS;
    default:
      return false;
  }
}
```

The four rules, against the design's Check lines (probability.md 342–357):

1. "The reader can quote the slate under a sack they moved" → a belief (q) sack has
   been dragged and everything is at rest. Settled matters: the slates must have
   re-priced before the quote counts.
2. "Both extremes reached and read" → `pUniform` (all five shares within 0.01 of
   0.2 — log₂ 5 ≈ 2.32 on the *unavoidable* slat) and `pSingle` (a share at 0.99+ —
   zero on that slat), both settled.
3. "The reader swaps which row leads and sees the gap change" → `gapShut` (kl ≤ 1e-9,
   which only the wheel's exact pour reaches) followed by `gapReopened` (kl ≥ 0.05
   after a nudge — either row; the challenge nudges q, the check line nudges p, the
   gate counts the gap either way).
4. "The reader sees cross-entropy collapse to one slate's number" → the truth row is
   certain (`max(p) ≥ 0.99`, settled). Step 4 arrives brim-full (START[3]), so the
   collapse is on the plate from arrival; the gate reads the row itself, not the
   latches — it needs no `seen`.

Consumer contract (P63 implements it): on every step arrival and on the initial mount
the scene rebuilds both rows from `START[step]`, resets all five latches to false, and
puts the wheel back to 0. `settled` is the scene's own drag-rest flag (all ten point
handles at rest and the wheel spring returned).

## Tests (write in full, exact)

Replace `checks.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import {
  checkMet, REOPEN_EPS, SHUT_EPS, SINGLE_EPS, START, UNIFORM_EPS, type CheckInputs,
} from "./checks";

const SEEN = { qMoved: false, pUniform: false, pSingle: false, gapShut: false, gapReopened: false };
const DEFAULT_P = [0.45, 0.25, 0.2, 0.07, 0.03];
const DEFAULT_Q = [0.5, 0.25, 0.125, 0.0625, 0.0625];

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { p: DEFAULT_P, q: DEFAULT_Q },
  settled: true,
  seen: { ...SEEN },
  ...over,
});

describe("START", () => {
  it("pins the four arrival states", () => {
    expect(START).toHaveLength(4);
    for (const s of START.slice(0, 3)) {
      expect(s.p).toEqual(DEFAULT_P);
      expect(s.q).toEqual(DEFAULT_Q);
    }
    expect(START[3].p).toEqual([1, 0, 0, 0, 0]);
    expect(START[3].q).toEqual([0.0625, 0.5, 0.25, 0.125, 0.0625]);
  });

  it("pins the latch thresholds", () => {
    expect([UNIFORM_EPS, SINGLE_EPS, SHUT_EPS, REOPEN_EPS]).toEqual([0.01, 0.99, 1e-9, 0.05]);
  });
});

describe("checkMet", () => {
  it("step 1 wants a belief sack moved and at rest", () => {
    expect(checkMet(at({ seen: { ...SEEN, qMoved: true } }))).toBe(true);
    expect(checkMet(at())).toBe(false);
    expect(checkMet(at({ settled: false, seen: { ...SEEN, qMoved: true } }))).toBe(false);
  });

  it("step 2 wants both extremes of the truth row, reached and at rest", () => {
    const both = { ...SEEN, pUniform: true, pSingle: true };
    expect(checkMet(at({ step: 1, seen: both }))).toBe(true);
    expect(checkMet(at({ step: 1, seen: { ...SEEN, pUniform: true } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...SEEN, pSingle: true } }))).toBe(false);
    expect(checkMet(at({ step: 1, settled: false, seen: both }))).toBe(false);
  });

  it("step 3 wants the gap shut by the pour and reopened by a nudge", () => {
    const both = { ...SEEN, gapShut: true, gapReopened: true };
    expect(checkMet(at({ step: 2, seen: both }))).toBe(true);
    expect(checkMet(at({ step: 2, seen: { ...SEEN, gapShut: true } }))).toBe(false);
    expect(checkMet(at({ step: 2, seen: { ...SEEN, gapReopened: true } }))).toBe(false);
    expect(checkMet(at({ step: 2, settled: false, seen: both }))).toBe(false);
  });

  it("step 4 wants the truth certain — it reads the row, not the latches", () => {
    const certain = [1, 0, 0, 0, 0];
    expect(checkMet(at({ step: 3, controls: { p: certain, q: DEFAULT_Q } }))).toBe(true);
    expect(checkMet(at({ step: 3, controls: { p: [0.99, 0.0025, 0.0025, 0.0025, 0.0025], q: DEFAULT_Q } }))).toBe(true);
    expect(checkMet(at({ step: 3 }))).toBe(false);
    expect(checkMet(at({ step: 3, settled: false, controls: { p: certain, q: DEFAULT_Q } }))).toBe(false);
  });

  it("says no to a step it does not know", () => {
    expect(checkMet(at({ step: 4 }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` — red:
   the stub has no `START`, no `Seen`, no thresholds — its `checkMet` answers `settled`
   alone.
2. Replace `checks.ts` with the file in Interface, verbatim. Same command — green.
3. Run the CHECK below, then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl
COMMIT: feat(entropy): check each step on its own counted fact