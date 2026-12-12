# Card P1: the bayes-rule model — town, sieve, posterior

Owner: qwen. Depends on: K6.

## Goal

The new plate counts households: a town of a thousand lots, a sieve that sifts them, an
iron cart that collects the positives. This card replaces `model.ts` and `model.test.ts`
wholesale with the design's Honesty pins — `town`, `sift`, `posterior`, and the numbers
9/59, 180 of 220, 8 of 11 — and replaces `Scene.tsx`, `checks.ts` and `checks.test.ts`
with minimal compiling stubs: the old three import the old model API (`STATIONS`) and
cannot compile against the new one. P2 and P4 supersede the stubs.

## Read

- `docs/lessons/probability.md` lines 75–113 (the six steps and the Honesty pins:
  function names, defaults, and the numbers 9/59, 180 of 220, 8 of 11).
- `src/viz/probability/bayes-rule/model.ts` lines 1–129 (what is replaced: `STATIONS` and
  every other old export vanish; the new model exports none of the old names).
- `src/viz/probability/bayes-rule/Scene.tsx` lines 26–48, `checks.ts` lines 1–33,
  `checks.test.ts` lines 1–10 (the old three import the old model API — `STATIONS`,
  `restsOn` — and die with the swap; this card stubs all three, P2 and P4 supersede).
- `src/viz/plate/engine/burin.js` lines 159–203 (`B.Ink`: `schedule`, `instant`, `build`)
  and `src/viz/plate/engine/plate.js` lines 67–96 (`borderInk`, `engraveText`).

## Files

- Modify: `src/viz/probability/bayes-rule/model.ts`
- Modify: `src/viz/probability/bayes-rule/model.test.ts`
- Modify: `src/viz/probability/bayes-rule/Scene.tsx`
- Modify: `src/viz/probability/bayes-rule/checks.ts`
- Modify: `src/viz/probability/bayes-rule/checks.test.ts`

## Interface

`model.ts` is pure maths: **no imports at all**. It carries its own tiny seeded PRNG
(mulberry32 from a 32-bit integer seed) and a seeded Fisher–Yates shuffle, so unit tests
never touch the canvas engine.

```ts
export interface Town {
  prevalence: number;
  n: number;
  /** length n, in a fixed order; true = an ill household (a shuttered lot on the town plan). */
  lots: readonly boolean[];
  /** Math.round(n * prevalence); well = n - ill. */
  ill: number;
  well: number;
}

/** Lay n households; a seeded shuffle picks which `ill` of them carry the sickness. */
export function town(prevalence: number, n = 1000, seed = 7): Town;

export interface Sift {
  /** Same length and order as `households`; true = tumbled through the mesh into the cart. */
  inCart: readonly boolean[];
  /** Ill through the mesh (true positives); ill who stayed home (missed, false negatives). */
  ill: number;
  missed: number;
  /** Well through the mesh (false alarms); well who stayed home (quiet). */
  well: number;
  quiet: number;
}

/** Run a town (or a cart's households) through the sieve once. */
export function sift(households: readonly boolean[], sensitivity = 0.9, specificity = 0.95, seed = 1): Sift;

/** P(ill | positive), exact: s·p / (s·p + (1−q)(1−p)), 0 when the denominator is 0. */
export function posterior(prevalence: number, sensitivity: number, specificity: number): number;
```

Rounding: `ill = Math.round(n * prevalence)`; within each group
`through = Math.round(group * rate)` — sensitivity for the ill, 1 − specificity for the
well — and the remainder stays home. `Math.round` halves go up, which is what lands the
design's numbers: 990 × 0.05 = 49.5 → **50**, 9 × 0.9 = 8.1 → **8**, 50 × 0.05 = 2.5 →
**3**. A seeded shuffle splits each group by index: the same `(input, seed)` yields the
same arrays, a different seed moves which lots are ill but never the counts. The step-6
second test is just `sift` re-run on the cart's households filtered by `inCart` — errors
are independent of the first by construction. No extra function.

The stub `Scene.tsx`, in full (P4 replaces this file; it draws only the border and the
running head, and imports nothing from `./model` or `./checks`):

```tsx
"use client";

/* Placeholder while the town-and-cart scene is rebuilt — P4 replaces this file.
   It must not import ./checks or ./model: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function BayesScene() {
  const lesson = useMemo(() => findLesson("bayes-rule"), []);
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
        engraveText(ctx, "Bayes' rule", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Bayes' rule" steps={steps} />;
}
```

The stubs `checks.ts` and `checks.test.ts`, in full (P2 replaces both with the real
per-step checks; the stub `checkMet` already has the shape P2 implements):

```ts
/* Placeholder — P2 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { wheel: number };
  settled: boolean;
  seen: { cartIll: number; cartWell: number; secondIll: number; secondWell: number };
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}
```

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — P2 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { wheel: 0.01 },
      settled: false,
      seen: { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 },
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `model.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import { posterior, sift, town } from "./model";

describe("town", () => {
  it("lays a thousand households and counts ten ill at 1 in 100", () => {
    const t = town(0.01);
    expect(t.n).toBe(1000);
    expect(t.lots).toHaveLength(1000);
    expect(t.ill).toBe(10);
    expect(t.well).toBe(990);
    expect(t.lots.filter(Boolean)).toHaveLength(10);
  });

  it("lays 200 ill lots at 1 in 5", () => {
    const t = town(0.2);
    expect(t.ill).toBe(200);
    expect(t.well).toBe(800);
    expect(t.lots.filter(Boolean)).toHaveLength(200);
  });

  it("is deterministic for a seed; the seed only moves which lots are ill", () => {
    const a = town(0.01, 1000, 3), c = town(0.01, 1000, 9);
    expect(town(0.01, 1000, 3).lots).toEqual(a.lots);
    expect(c.lots).not.toEqual(a.lots);
    expect(c.lots.filter(Boolean)).toHaveLength(10);
  });
});

describe("sift", () => {
  it("lets 9 of the 10 ill through and 50 of the 990 well — the cart holds 59", () => {
    const s = sift(town(0.01).lots);
    expect(s.ill).toBe(9);
    expect(s.well).toBe(50);
    expect(s.missed).toBe(1);
    expect(s.quiet).toBe(940);
    expect(s.inCart).toHaveLength(1000);
    expect(s.inCart.filter(Boolean)).toHaveLength(59);
  });

  it("fills the cart with 180 ill of 220 at 1 in 5", () => {
    const s = sift(town(0.2).lots);
    expect(s.ill).toBe(180);
    expect(s.missed).toBe(20);
    expect(s.well).toBe(40);
    expect(s.inCart.filter(Boolean)).toHaveLength(220);
  });

  it("sifts the cart a second time with independent errors: 8 ill of 11", () => {
    const t = town(0.01);
    const first = sift(t.lots);
    const survivors = t.lots.filter((_, i) => first.inCart[i]);
    expect(survivors).toHaveLength(59);
    const second = sift(survivors);
    // 9 × 0.9 = 8.1 → 8 ill; 50 × 0.05 = 2.5 → 3 well (halves go up).
    expect(second.ill).toBe(8);
    expect(second.well).toBe(3);
    expect(second.inCart.filter(Boolean)).toHaveLength(11);
  });

  it("honours the sensitivities and specificities it is given", () => {
    const s = sift(town(0.01).lots, 1, 1);
    expect(s.ill).toBe(10);
    expect(s.well).toBe(0);
    expect(s.missed).toBe(0);
  });

  it("is deterministic for a seed", () => {
    const lots = town(0.01).lots;
    expect(sift(lots, 0.9, 0.95, 4).inCart).toEqual(sift(lots, 0.9, 0.95, 4).inCart);
  });
});

describe("posterior", () => {
  it("is about 9 of 59 at 1 in 100", () => {
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(9 / 59, 2);
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(0.1538, 3);
  });

  it("matches the counted cart to within the rounding", () => {
    const s = sift(town(0.01).lots, 0.9, 0.95, 5);
    expect(s.ill / (s.ill + s.well)).toBeCloseTo(posterior(0.01, 0.9, 0.95), 1);
  });

  it("rises with prevalence and stays 0 when no one can test positive", () => {
    expect(posterior(0.2, 0.9, 0.95)).toBeGreaterThan(posterior(0.01, 0.9, 0.95));
    expect(posterior(1, 0, 1)).toBe(0);
  });
});
```

## Steps

1. Write the new `model.ts` exactly to the interface above (own mulberry32 + Fisher–Yates,
   no imports). Run `npx vitest run src/viz/probability/bayes-rule/model.test.ts` — red.
2. Replace `model.test.ts` with the file above. Same command — green.
3. Replace `Scene.tsx`, `checks.ts` and `checks.test.ts` with the stubs above, verbatim.
   Run `npx tsc --noEmit -p .` and `npx vitest run src/viz/probability/bayes-rule` — green.
4. Run the check below. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): replace the model with town, sift and posterior
