# Card P60: Entropy — model.ts + model.test.ts

Owner: qwen. Depends on: K6.

Read first: `docs/build/CARD-TEMPLATE.md` "Rules every card follows" (all),
`docs/lessons/probability.md` lines 290–372 (the entropy design — the Honesty
pins are what this card encodes: log base 2, probability floor 0.001, slats read
*unavoidable* H(p), *paid* H(p,q), *the gap* KL; the running head "Bits" is pinned
at line 322), `docs/build/cards/p1-bayes-model.md` (the house pattern this card
copies: stubs that compile, tests in full, inline CHECK/COMMIT),
`src/viz/probability/entropy-cross-entropy-kl/model.ts` (all 49 lines; replaced
wholesale — read only so the card can say what dies),
`src/viz/kit/math/rng.ts` (`createRng`, `rng.next()`).

## Goal

Replace the lesson's maths file wholesale. Today `model.ts` speaks of "next words"
(`outcomes = ["mat","sofa","floor","roof","moon"]`, `oneHot`) and `model.test.ts`
tests words; the new picture is five sacks of grain on a granary floor — wheat,
barley, oats, rye, beans — truth shares p below, belief shares q on the mezzanine.
The maths is unchanged: log base 2 everywhere, bits, floor 0.001.

What dies: the exported `outcomes` word list and the exported `oneHot` helper (the
scene names crops itself via `CROPS`; the one-hot test is restated over "the truth
is all wheat"), and with them `form.ts` — it imports `outcomes` (line 12) and is
the only remaining importer once the stub Scene drops it. `tsconfig` type-checks
every `.ts` under `src/`, so an orphan that imports a dead export fails `tsc`:
this card deletes `form.ts` (a plan amendment — the finish card's delete becomes
a no-op). Everything else survives with identical behaviour: `FLOOR`,
`normalise`, `setProbability`, `surprisal`, `entropy`, `crossEntropy`, `kl`,
`perplexity` — the card does not invent new maths.

## Files

- Modify: `src/viz/probability/entropy-cross-entropy-kl/model.ts` (replace whole file)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/model.test.ts` (replace whole file)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (p1-style stub; P63 replaces it)
- Create: `src/viz/probability/entropy-cross-entropy-kl/checks.ts` (stub; P61 replaces it)
- Create: `src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` (stub; P61 replaces it)
- Delete: `src/viz/probability/entropy-cross-entropy-kl/form.ts` (imports `outcomes`; amendment above)

## Interface

`model.ts` exports exactly (bodies verbatim from today's file — same behaviour,
new doc comments in grain words):

```ts
export const CROPS: readonly string[];   // ["wheat","barley","oats","rye","beans"]; index 0 = the brim sack of step 4
export const FLOOR: number;              // 0.001 — the design's probability floor
const log2 = (x: number) => Math.log(x) / Math.LN2;   // stays private
export function normalise(weights: readonly number[]): number[];  // share of the total; all-zero → even shares
export function setProbability(dist: readonly number[], i: number, value: number, floor?: number): number[];
export const surprisal = (q: readonly number[]) => q.map((x) => -log2(x));  // −log₂ q, bits per slate
export function entropy(p: readonly number[]): number;     // H(p) = −Σ p log₂ p, bits — the *unavoidable* slat
export function crossEntropy(p: readonly number[], q: readonly number[]): number;  // H(p,q) — the *paid* slat
export function kl(p: readonly number[], q: readonly number[]): number;            // H(p,q) − H(p) ≥ 0 — the gap slat
export const perplexity = (p: readonly number[], q: readonly number[]) => Math.pow(2, crossEntropy(p, q));
```

Behaviour pins the tests below hold to (from today's file):

- `normalise` divides by the total (all-zero → `1/n` each). It does NOT floor.
- `setProbability` clamps `value` to `[floor, 1 − floor·(n−1)]`, gives entry i that
  value, spreads the remainder over the others in their old proportions, floors
  each at `floor`, renormalises. The `floor` parameter defaults to 0.
- `surprisal` maps every entry (a zero entry prices at Infinity — the slates never
  read a zero share).
- `entropy`, `crossEntropy`, `kl` skip zero-weight terms (`x > 0` guard); a
  one-sack truth therefore makes `entropy` exactly `0` (`.toBe(0)`, not closeTo).
- `perplexity` is `2 ** H(p,q)`.

No mention of words, bars, slits or spotlights anywhere in the file.

The stub `Scene.tsx`, in full (P63 replaces this file; it imports nothing from
`./model` or `./checks` — the old Scene's `./form` import at line 8 and model
import at line 9 both drop; the running head is the plate's, *Bits*, design line
322; the lesson title stays the accessible label):

```tsx
"use client";

/* Placeholder while the granary scene is rebuilt — P63 replaces this file.
   It must not import ./checks or ./model: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function EntropyScene() {
  const lesson = useMemo(() => findLesson("entropy-cross-entropy-kl"), []);
  const steps = lesson?.steps ?? [];
  const mount: PlateMount = (host) => {
    let ink: B.Ink | null = null;
    host.ready();
    return {
      build() {
        ink = new B.Ink();
        borderInk(ink, [70, 44, 1850, 1036]);
        ink.instant("main");
        ink.build();
      },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Bits", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Entropy, cross-entropy and KL" steps={steps} />;
}
```

The stubs `checks.ts` and `checks.test.ts`, in full (P61 replaces both; the stub
`checkMet` already has the shape P61 implements — `i.settled` alone):

```ts
/* Placeholder — P61 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[] };
  settled: boolean;
  seen: { qMoved: boolean; pUniform: boolean; pSingle: boolean; gapShut: boolean; gapReopened: boolean };
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}
```

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — P61 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { p: [0.45, 0.25, 0.2, 0.07, 0.03], q: [0.5, 0.25, 0.125, 0.0625, 0.0625] },
      settled: false,
      seen: { qMoved: false, pUniform: false, pSingle: false, gapShut: false, gapReopened: false },
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (write in full, exact)

`model.test.ts`, replacing the word tests wholesale:

```ts
import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import {
  CROPS, FLOOR, crossEntropy, entropy, kl, normalise, perplexity, setProbability, surprisal,
} from "./model";

const randomDist = (rng: ReturnType<typeof createRng>, n = 5) =>
  normalise(Array.from({ length: n }, () => rng.next() + 0.01));
const uniform = () => normalise([1, 1, 1, 1, 1]);

describe("the five sacks — grain maths in bits", () => {
  it("prices surprise in bits: half a share costs 1, a quarter 2, 1/1024 costs 10", () => {
    const q = normalise([0.5, 0.25, 0.125, 0.125, 0]);
    expect(surprisal(q)[0]).toBeCloseTo(1, 12);
    expect(surprisal(q)[1]).toBeCloseTo(2, 12);
    expect(surprisal([0.5, 0.25, 1 / 1024])[2]).toBeCloseTo(10, 12);
  });

  it("makes five even sacks cost log₂ 5 bits and a single sack cost nothing", () => {
    expect(entropy(uniform())).toBeCloseTo(Math.log2(5), 12);
    expect(entropy(normalise([1, 0, 0, 0, 0]))).toBe(0);
  });

  it("splits the paid share: cross-entropy = unavoidable + gap", () => {
    const rng = createRng(4);
    for (let k = 0; k < 50; k++) {
      const p = randomDist(rng);
      const q = randomDist(rng);
      expect(crossEntropy(p, q)).toBeCloseTo(entropy(p) + kl(p, q), 10);
    }
  });

  it("never lets the gap go negative, and shuts it only when the rows match", () => {
    const rng = createRng(8);
    for (let k = 0; k < 200; k++) expect(kl(randomDist(rng), randomDist(rng))).toBeGreaterThanOrEqual(0);
    const p = randomDist(rng);
    expect(kl(p, p)).toBeCloseTo(0, 12);
  });

  it("is not symmetric — which row leads changes the price", () => {
    const p = [0.8, 0.1, 0.05, 0.03, 0.02];
    const q = [0.2, 0.2, 0.2, 0.2, 0.2];
    expect(kl(p, q)).not.toBeCloseTo(kl(q, p), 3);
  });

  it("when the truth is all wheat, the loss is one slate's number", () => {
    const q = [0.6, 0.2, 0.1, 0.07, 0.03];
    const truth = normalise([1, 0, 0, 0, 0]);
    expect(crossEntropy(truth, q)).toBeCloseTo(-Math.log2(0.6), 12);
    expect(crossEntropy(truth, q)).toBeCloseTo(surprisal(q)[0], 12);
    expect(perplexity(truth, q)).toBeCloseTo(1 / 0.6, 12);
  });

  it("gives an even guess over an even truth a perplexity of five", () => {
    expect(perplexity(uniform(), uniform())).toBeCloseTo(5, 10);
  });

  it("dragging one sack keeps the granary whole and the rest in proportion", () => {
    const q = setProbability([0.4, 0.3, 0.2, 0.1], 0, 0.7);
    expect(q[0]).toBeCloseTo(0.7, 12);
    expect(q.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(q[1] / q[2]).toBeCloseTo(1.5, 12);
    const floored = setProbability([0.25, 0.25, 0.25, 0.25], 1, 1, FLOOR);
    expect(Math.min(...floored)).toBeGreaterThanOrEqual(FLOOR * 0.99);
  });

  it("names the five crops in floor order, wheat first", () => {
    expect(CROPS).toEqual(["wheat", "barley", "oats", "rye", "beans"]);
  });
});
```

Why these numbers: `normalise([0.5, 0.25, 0.125, 0.125, 0])` sums to exactly 1, so
the shares pass through untouched and `surprisal` reads exactly 1 and 2 bits — the
design's step-1 slate prices (½ → 1 bit, ¼ → 2, 1/1024 → 10). The split, Gibbs and
asymmetry tests are the old file's, re-seeded identically (`createRng(4)` × 50,
`createRng(8)` × 200) so the proofs carry over. The `setProbability` test is the
old file's last test unchanged — proportions and floor are drag mechanics, not
words. All assertions were run against today's bodies and pass.

## Steps

1. Read the design (lines 290–372), today's `model.ts` (all 49 lines) and today's
   `model.test.ts` (all 48 lines).
2. Write the new `model.ts`: the ten exports above (nine survivors + `CROPS`),
   minus `outcomes` and `oneHot`; every body copied verbatim from today's file;
   doc comments rewritten in granary words (sacks, shares, slates, gap — no
   "words", no "model slits").
3. Replace `model.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/model.test.ts` —
   green (the bodies are verbatim, so the old proofs carry over).
4. Replace `Scene.tsx` with the stub above — it drops the `./form` import and every
   model import. Grep `src/` for `outcomes`: the only importer left is `form.ts`
   (line 12). Delete `form.ts`.
5. Create the `checks.ts` and `checks.test.ts` stubs above, verbatim. Run
   `npx tsc --noEmit -p .` — green.
6. Run the CHECK below, then write the report. Do not touch
   `src/content/curriculum/lessons/probability.ts` (P62) or `src/viz/plate-lessons.ts`
   (the slug is already registered; the finish card's registration is a no-op).

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl
COMMIT: feat(entropy): the granary model — sacks, slates and the gap