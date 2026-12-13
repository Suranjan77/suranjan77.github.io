# Card P60: the entropy model — sacks of grain, slates in bits

Owner: qwen. Depends on: K6.

## Goal

The plate stops speaking of words: five sacks stand on the granary floor — wheat,
barley, oats, rye, beans — and a second row along the mezzanine holds what you believe
before you look. This card replaces `model.ts` and `model.test.ts` wholesale with the
design's bit maths: `CROPS`, `FLOOR`, `setProbability`, `surprisal`, `entropy`,
`crossEntropy`, `kl`, `perplexity` — pinned to the numbers the tests demand: log₂ is
exact at every power of ½, uniform-over-five lands on the double `Math.log2(5)`, a
one-hot truth row collapses cross-entropy onto a single slate's −log₂ q, and no drag can
ever produce a zero — the floor default becomes `FLOOR`, not today's `0`. This card also
replaces `Scene.tsx` with the p1 stub: the old Scene imports seven model names and
`./form`, and cannot compile against the new one. It creates compiling `checks.ts` /
`checks.test.ts` stubs and deletes `form.ts`: `form.ts` imports `outcomes`, one of the
three names this rewrite kills (`outcomes`, `normalise`, `oneHot`), and tsconfig
type-checks every `.ts` under `src/` — a plan amendment, as in C1. p61 replaces the
checks stubs; p63 replaces Scene.tsx.

## Read

- `docs/lessons/probability.md` lines 290–369 (the whole entropy section: the subject,
  the five crops at x = 300…1100, the four steps, and the Honesty pins — bits, the
  0.001 floor, slates that never read ∞).
- `src/content/curriculum/lessons/probability.ts` lines 261–313 (the live entry: its four
  steps still speak of words and "mat". p62 rewrites the copy; this card touches no
  content file.)
- `src/viz/probability/entropy-cross-entropy-kl/model.ts` (what is replaced. Its exports
  are `outcomes`, `FLOOR`, `normalise`, `setProbability`, `surprisal`, `entropy`,
  `crossEntropy`, `kl`, `perplexity`, `oneHot`; all six surviving function bodies carry
  over from today's file — what changes is `outcomes` → `CROPS`, the floor default, and
  the two dropped names.)
- `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` lines 8–9 and
  `form.ts` line 12 (the importers that die with the swap: Scene imports seven model
  names and `EntropyLightForm`; `form.ts` imports `outcomes` only. Verified: nothing
  outside this folder imports either file.)
- `src/viz/plate/engine/burin.js` lines 159–203 (`B.Ink`: `schedule`, `instant`,
  `build`) and `src/viz/plate/engine/plate.js` lines 67–96 (`borderInk`, `engraveText`).

## Files

- Modify: `src/viz/probability/entropy-cross-entropy-kl/model.ts` (replace whole file)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/model.test.ts` (replace whole file)
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (p1-style stub; p63 replaces it)
- Create: `src/viz/probability/entropy-cross-entropy-kl/checks.ts` (stub; p61 replaces it)
- Create: `src/viz/probability/entropy-cross-entropy-kl/checks.test.ts` (stub; p61 replaces it)
- Delete: `src/viz/probability/entropy-cross-entropy-kl/form.ts` (imports `outcomes`; amendment above)

## Interface

### `model.ts` — pure maths, no imports

Pinned exactly:

- `export const CROPS = ["wheat", "barley", "oats", "rye", "beans"] as const`
  — the five sacks in floor order, left to right (design line 305). Today's `outcomes`
  (words) is gone.
- `export const FLOOR = 0.001` — unchanged from today: the smallest share a drag may
  leave a sack, so every surprise stays finite and no slate ever reads ∞.
- `const log2 = (x: number) => Math.log(x) / Math.LN2` — module-private, unchanged.
  Bits throughout; the Honesty pin says libraries using nats differ only by an ln 2
  rescale — that goes on the slat's foot in p65, not into this file.
- `export function setProbability(dist: readonly number[], i: number, value: number, floor = FLOOR): number[]`
  — today's body verbatim except one default: `floor = 0` becomes `floor = FLOOR`. The
  clamp is `Math.max(floor, Math.min(1 - floor * (dist.length - 1), value))`; the other
  sacks scale proportionally into `(1 − v)`, each is raised to the floor, and the row
  renormalises. With today's `0` default a drag to the end produced exact zeros; the
  design forbids that ("the model never assigns exactly zero"), so the guarantee must
  hold for callers who omit the argument.
- `export const surprisal = (q: readonly number[]) => q.map((x) => -log2(x))`
  — the slate leaning against each mezzanine sack: what a wrong guess costs, in bits.
  Body unchanged from today.
- `export function entropy(p: readonly number[]): number` — the *unavoidable* slat's
  number; a zero-share sack contributes nothing (`x > 0 ? acc - x * log2(x) : acc`,
  initialiser 0). Body unchanged.
- `export function crossEntropy(p: readonly number[], q: readonly number[]): number`
  — the *paid* slat; same shape with `- x * log2(q[i])`, initialiser 0. Body unchanged.
- `export function kl(p: readonly number[], q: readonly number[]): number` — the gap
  slat: `+ x * log2(x / q[i])`, initialiser 0. ≥ 0, zero exactly when the rows match,
  and asymmetric (step 3's check). Body unchanged.
- `export const perplexity = (p: readonly number[], q: readonly number[]) => Math.pow(2, crossEntropy(p, q))`
  — engraved beside the paid slat in step 4. Body unchanged.

`normalise` and `oneHot` are gone — nothing on the new plate needs them:
`setProbability` already keeps a row summing to one, and a certain truth is the literal
`[1, 0, 0, 0, 0]`.

### The stubs, in full

`Scene.tsx` (p1's shape; p63 replaces this file — it imports nothing from `./model` or
`./checks`; the running head is the plate's, *Bits*):

```tsx
"use client";

/* Placeholder while the granary floor is redrawn — p63 replaces this file.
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
  return <PlateStage mount={mount} label="Entropy" steps={steps} />;
}
```

`checks.ts` (p61 replaces this file):

```ts
/* Placeholder — p61 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[]; wheel: number | null; seen: Set<number> };
}

export function checkMet(_i: CheckInputs): boolean {
  return false;
}
```

`checks.test.ts` (p61 replaces this file):

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — p61 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("says no to everything until p61 gives it facts", () => {
    const i: CheckInputs = { step: 0, controls: { p: [], q: [], wheel: null, seen: new Set() } };
    expect(checkMet(i)).toBe(false);
  });
});
```

## Tests (copy exactly)

```ts
import { describe, expect, it } from "vitest";
import {
  CROPS,
  crossEntropy,
  entropy,
  FLOOR,
  kl,
  perplexity,
  setProbability,
  surprisal,
} from "./model";

const U = [0.2, 0.2, 0.2, 0.2, 0.2];      // level grain: five equal sacks
const P = [0.45, 0.25, 0.2, 0.07, 0.03];  // today's truth row — the drags below start here
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];  // a lopsided belief row

describe("the five sacks", () => {
  it("wheat, barley, oats, rye, beans — left to right on the floor", () => {
    expect(CROPS).toEqual(["wheat", "barley", "oats", "rye", "beans"]);
    expect(FLOOR).toBe(0.001);
  });
});

describe("surprise is exact at the powers of one half", () => {
  it("½ costs 1 bit, ¼ costs 2, 1/1024 costs 10 — to the last double", () => {
    expect(surprisal([0.5])[0]).toBe(1);
    expect(surprisal([0.25])[0]).toBe(2);
    expect(surprisal([1 / 1024])[0]).toBe(10);
  });
});

describe("entropy — the unavoidable slat", () => {
  it("uniform over five crops is log₂ 5 bits", () => {
    expect(entropy(U)).toBeCloseTo(Math.log2(5), 12);
  });
  it("one certain crop costs nothing at all", () => {
    expect(entropy([1, 0, 0, 0, 0])).toBe(0);
  });
});

describe("setProbability — grain conserved, row sums to one", () => {
  it("a drag to ½ lands exactly there; the others keep their proportions", () => {
    const dragged = setProbability(P, 0, 0.5);
    expect(dragged[0]).toBe(0.5);
    expect(dragged.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(dragged[1] / dragged[2]).toBe(0.25 / 0.2);
  });
  it("dragging oats to 0.6 gives the clean row", () => {
    expect(setProbability(P, 2, 0.6)).toEqual([0.225, 0.125, 0.6, 0.035, 0.015]);
  });
  it("brimming wheat from level grain lands at exactly 1 − 4·FLOOR", () => {
    const brimmed = setProbability(U, 0, 1);
    expect(brimmed[0]).toBe(0.996);
    expect(brimmed.every((x) => x > 0)).toBe(true);
  });
  it("brimming from the lopsided truth row still leaves every sack positive", () => {
    const brimmed = setProbability(P, 0, 1);
    expect(brimmed.every((x) => x > 0)).toBe(true);
  });
});

describe("the gap and the price", () => {
  it("cross-entropy is entropy plus the KL gap, to a double's breath", () => {
    expect(entropy(U) + kl(U, Q50)).toBeCloseTo(crossEntropy(U, Q50), 12);
  });
  it("the gap shuts to zero exactly when the rows match", () => {
    expect(kl(U, U)).toBe(0);
  });
  it("and it is not a distance: swapping the rows changes it", () => {
    expect(kl(U, Q50)).not.toBe(kl(Q50, U));
  });
});

describe("the training loss collapses to one slate", () => {
  it("with a certain truth, cross-entropy is just −log₂ q(wheat)", () => {
    expect(crossEntropy([1, 0, 0, 0, 0], Q50)).toBe(surprisal(Q50)[0]);
    expect(crossEntropy([1, 0, 0, 0, 0], Q50)).toBe(1);
  });
  it("perplexity is two to that power: here, 2", () => {
    expect(perplexity([1, 0, 0, 0, 0], Q50)).toBe(2);
  });
});

describe("the floor keeps every slate finite", () => {
  it("the floor row still sums to one and its entropy is finite", () => {
    const floorRow = [1 - 4 * FLOOR, FLOOR, FLOOR, FLOOR, FLOOR];
    expect(floorRow.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(Number.isFinite(entropy(floorRow))).toBe(true);
  });
  it("the deepest slate reads log₂ 1000 bits — never ∞", () => {
    expect(surprisal([FLOOR])[0]).toBeCloseTo(Math.log2(1000), 12);
  });
});
```

## Behaviour checklist

- No behaviour: this card touches no interactive surface. The stub Scene draws a static
  frame (border and running head); the tests are pure functions — no jsdom, no DOM.
- Verify with a grep that no file under `src/` still imports `outcomes`, `normalise` or
  `oneHot` from this folder, or `./form` — the only importers were the old Scene
  (stubbed above: it imported `outcomes` and `EntropyLightForm`) and `form.ts` itself
  (deleted; `tsc` type-checks every file under `src/`).

## Steps

1. Write the new `model.ts` exactly to the interface above (no imports). All six
   surviving function bodies carry over from today's file verbatim; the only changes are
   `CROPS` in place of `outcomes`, the `FLOOR` default on `setProbability`, and dropping
   `normalise` and `oneHot`.
2. Replace `model.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/model.test.ts` — green.
3. Replace `Scene.tsx` with the stub above and create the two `checks` stubs. Delete
   `form.ts` — the grep confirms the old Scene was its only importer, and the stub has
   already dropped that import. Run `npx tsc --noEmit -p .` — green.
4. Run the check below, then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl
COMMIT: feat(entropy): the granary's bit maths — model rewrite, stubs, form.ts deleted
