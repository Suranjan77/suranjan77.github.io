# Card P61: the entropy checks — five flags on hand-dragged grain

Owner: qwen. Depends on: P60.

## Goal

Replace P60's two `checks` stubs with the real per-step facts. The plate has ten sack
sliders and a transfer wheel, so the gates are built from five counted facts about what
the reader's *hand* did — `qMoved`, `poured`, `pNudged`, `pLevel`, `pCertain` — and one
step whose gate is a state fact: at brim-full truth, cross-entropy equals the certain
crop's slate to within a tenth of a bit. The wheel's pour never counts toward a drag
fact; the scene keeps the distinction (p63 wires it). Tolerances are pinned here so the
frame can watch into the same numbers the gates answer with.

## Read

- `docs/lessons/probability.md` lines 290–369 — the four steps and their check lines
  (lines 337–357): "the reader can quote the slate under a sack they moved"; "both
  extremes reached and read"; "swaps which row leads … it is not a distance"; "sees
  cross-entropy collapse to one slate's number". The Control block (lines 324–335) is
  what the flags may witness: ten `createPoint` sack handles, vertical drags, and the
  wheel that "pours p's shares into q … and springs back to 0".
- `src/content/curriculum/lessons/probability.ts` lines 261–313 — the live entry; its
  four steps still speak of words and bars. p62 rewrites the copy; this card touches no
  content file.
- `docs/build/cards/p60-entropy-model.md` — the model the gates compute with:
  `FLOOR`, `setProbability`, `surprisal`, `entropy`, `crossEntropy`, `kl`. Brim-full is
  exactly `1 − 4·FLOOR = 0.996`; `H(brim row) = 0.0456…` bits, not zero — the floor
  keeps it finite, which is why the certain witness is a slack, not an equality.

## Files

- Modify: `src/viz/probability/entropy-cross-entropy-kl/checks.ts` (replace stub)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` (replace stub)

## Interface — `checks.ts`

Pinned exactly. Imports only from `./model`:

```ts
import { crossEntropy, surprisal } from "./model";
```

Five seen facts, all set by the scene (p63) and none settable by the wheel:

- `MOVED = 0.05` — a share change that counts as "moved": five percentage points,
  fifty floors deep, far beyond drift or float dust. Exported so p63's watch handlers
  use the same number the gate story promises.
- `LEVEL_SLACK = 0.01` — bits of slack around log₂ 5 for the level witness. At a
  spread of ±0.04 per sack the unavoidable slat deviates 0.0069 bits (printer: spread
  0.02 → 0.0018, 0.04 → 0.0069, 0.05 → 0.0106) — the slack is generous where H is
  flat-topped, exact where it matters.
- `BRIM_SLACK = 0.05` — bits of slack at the certain end. Brim-full reads 0.0456;
  anything less dragged (90% top sack reads ≈ 0.8) fails. Exported likewise.
- `CERTAIN = 0.99` — the step-4 certainty clause: brim is 0.996, so 0.99 admits float
  dust but rejects every near-miss drag.
- `COLLAPSE_TOL = 0.1` — the step-4 identity slack. Worst case over all q rows at
  brim-full truth: |0.004·log₂ q_k| ≤ 0.0399 and |0.001·Σ log₂ q_j| ≤ 0.0399, so the
  collapse never exceeds 0.0798 bits (printer confirms both corners: 0.0087 with a
  lopsided q, 0.0398 with an all-floor q).

```ts
export interface Seen {
  /** A belief sack dragged ≥ MOVED by the reader's hand — never by the wheel's pour. */
  qMoved: boolean;
  /** The transfer wheel turned to its stop (1) at least once. */
  poured: boolean;
  /** A truth sack dragged ≥ MOVED by the reader's hand. */
  pNudged: boolean;
  /** The unavoidable slat read log₂ 5 within LEVEL_SLACK bits. */
  pLevel: boolean;
  /** The unavoidable slat read ≈ zero, within BRIM_SLACK bits. */
  pCertain: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[] };
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      return i.seen.qMoved;
    case 1:
      return i.seen.pLevel && i.seen.pCertain;
    case 2:
      return i.seen.poured && i.seen.pNudged;
    case 3: {
      const p = i.controls.p;
      const top = Math.max(...p);
      if (top < CERTAIN) return false;
      const k = p.indexOf(top);
      return Math.abs(crossEntropy(p, i.controls.q) - surprisal(i.controls.q)[k]) <= COLLAPSE_TOL;
    }
    default:
      return false;
  }
}
```

Gate rationale, one line each — the check line they answer:

- Step 1 `qMoved`: the reader moved a belief sack, so the slate under it has a number
  worth quoting. The wheel is excluded because step 1 is about hands on sacks.
- Step 2 `pLevel && pCertain`: "both extremes reached and read" — the two readings of
  the unavoidable slat, log₂ 5 and ≈ zero, witnessed through H itself so the flag and
  the engraving can never disagree.
- Step 3 `poured && pNudged`: the pour shutters the gap to zero; a hand nudge of the
  truth row after it is the "swap which row leads" witness — q follows nothing, and the
  gap moves anyway. Not a distance.
- Step 4 certainty-and-collapse: with truth at brim-full, the paid slat reads one
  slate's number within a tenth of a bit — the training loss is −log₂ q(certain crop).

## Tests (copy exactly)

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs, type Seen } from "./checks";
import { entropy, setProbability } from "./model";

const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];
const U = [0.2, 0.2, 0.2, 0.2, 0.2];
const BRIM = setProbability(U, 0, 1); // wheat brim-full: [0.996, 0.001, 0.001, 0.001, 0.001]

const none: Seen = { qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false };
const at = (over: Partial<Seen>): Seen => ({ ...none, ...over });

describe("step 1 — quote the slate under a sack they moved", () => {
  it("nothing dragged, nothing passed", () => {
    expect(checkMet({ step: 0, controls: { p: U, q: Q50 }, seen: none })).toBe(false);
  });
  it("a hand on the belief sacks is the whole fact", () => {
    expect(checkMet({ step: 0, controls: { p: U, q: Q50 }, seen: at({ qMoved: true }) })).toBe(true);
  });
});

describe("step 2 — both extremes reached and read", () => {
  it("level alone is half the check", () => {
    expect(checkMet({ step: 1, controls: { p: U, q: Q50 }, seen: at({ pLevel: true }) })).toBe(false);
  });
  it("both extremes together shut the step", () => {
    expect(checkMet({ step: 1, controls: { p: U, q: Q50 }, seen: at({ pLevel: true, pCertain: true }) })).toBe(true);
  });
  it("the witnesses are real readings, not labels", () => {
    const levelish = [0.22, 0.2, 0.2, 0.19, 0.19];
    expect(Math.abs(entropy(levelish) - Math.log2(5))).toBeLessThan(0.01);
    expect(entropy(BRIM)).toBeLessThan(0.05);
  });
});

describe("step 3 — pour, then nudge the truth by hand", () => {
  it("a nudge without the pour is not the swap witness", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ pNudged: true }) })).toBe(false);
  });
  it("the pour alone shut the gap but proved nothing about direction", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ poured: true }) })).toBe(false);
  });
  it("pour plus a hand nudge is the whole fact", () => {
    expect(checkMet({ step: 2, controls: { p: U, q: Q50 }, seen: at({ poured: true, pNudged: true }) })).toBe(true);
  });
});

describe("step 4 — the loss collapses to one slate", () => {
  it("brim-full truth pays exactly one slate's number", () => {
    expect(checkMet({ step: 3, controls: { p: BRIM, q: Q50 }, seen: none })).toBe(true);
  });
  it("even with every slate at the floor, the collapse holds", () => {
    const floorQ = [0.996, 0.001, 0.001, 0.001, 0.001];
    expect(checkMet({ step: 3, controls: { p: BRIM, q: floorQ }, seen: none })).toBe(true);
  });
  it("a near-certain drag is not brim-full", () => {
    const nearly = setProbability(U, 0, 0.9);
    expect(checkMet({ step: 3, controls: { p: nearly, q: Q50 }, seen: none })).toBe(false);
  });
});

describe("out of range", () => {
  it("no step beyond three answers yes", () => {
    expect(checkMet({ step: 4, controls: { p: U, q: Q50 }, seen: at({ qMoved: true }) })).toBe(false);
  });
});
```

Every literal above is printer-verified (`p61-print.js`): brim collapse diff 0.0087
(Q50) and 0.0398 (floor q), both inside 0.1; `setProbability(U, 0, 0.9)` tops at 0.9,
below CERTAIN; level-ish deviates 0.0021 bits, brim entropy 0.0456 bits.

## Behaviour checklist

- No behaviour yet: this card touches no interactive surface. The scene still draws the
  P60 stub frame; the flags it will set are specified above for p63 to wire — the wheel
  pour writes q sacks programmatically and must never raise `qMoved` or `pNudged`.
- `checks.ts` imports only `crossEntropy` and `surprisal` from `./model`; no DOM, no
  engine, no React.

## Steps

1. Write `checks.ts` exactly to the interface above. Run
   `npx tsc --noEmit -p .` — green.
2. Replace `checks.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` — green.
3. Run the check below, then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl
COMMIT: feat(entropy): five flags on hand-dragged grain, gates pinned to printer literals
