# Card P68: the finish gate — entropy stands as a plate

Owner: qwen. Depends on: P67.

## Goal

The entropy slice is complete: model, checks, lesson text, scene frame and every drawn
element — granary, question walls, chalk slats, transfer wheel — are in place. This card
pins what a finish owns: that `"entropy-cross-entropy-kl"` stands in the plate registry
and the folder hangs together end to end under the design's own numbers. One
`finish.test.ts`, then the lesson's full check through `npm run build`. Unlike Bayes,
the registration is a **real action** — the slug is not yet on the plate set — while the
old-file deletion verifies as a no-op: P60 deleted `form.ts` after its grep, and this
lesson never had a `data.ts`. Steps keeps the conditional branch should anything have
drifted, and records the evidence.

## Read

- `docs/superpowers/plans/2026-12-10-lesson-compositions.md` lines 254–256 — what every
  lesson's finish card owns: register the slug if new; delete `form.ts` and `data.ts`
  after a grep shows no other importer.
- `src/viz/plate-lessons.ts` lines 1–8 — the registry set: `"entropy-cross-entropy-kl"`
  is **not** among the nine slugs today. Registration is real; Steps adds it.
- `src/viz/registry.tsx` line 18 — the slug already routes to the scene's dynamic import;
  the registry is untouched. `isPlateLesson` flips the page shell to the plate layout.
- `docs/build/cards/p60-entropy-model.md` lines 36–49 and 261–264 — `form.ts` was deleted
  there: the old Scene (its only importer of `./form`, verified by grep) and `form.ts`
  itself were the importers, and P60's stub dropped the import before the delete. No
  `data.ts` ever lived in this folder. The deletion is a no-op here.
- `docs/build/cards/p60-entropy-model.md` (interface) — the model's exports:
  `surprisal`, `entropy`, `crossEntropy`, `kl`, `perplexity`, `setProbability`, `CROPS`,
  `FLOOR`. `docs/build/cards/p61-entropy-checks.md` — `checkMet`'s four gates and the
  printer's collapse corner: 0.0087 bits with a lopsided q at brim-full truth.
- `docs/build/cards/p66-entropy-chalk-slats.md` — the three slats read H(p), the KL gap
  and H(p, q); the finish test re-checks those readings end to end.

## Files

- Create: `src/viz/probability/entropy-cross-entropy-kl/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (add `"entropy-cross-entropy-kl"` to the set)

No Delete lines: `form.ts` is gone (P60) and `data.ts` never existed — both verified
below. A Files line for a path that does not exist is not honest; if Steps finds drift,
it acts per the plan's words and then lists what it did here.

## The two contract actions

- **Registration — real.** `plateLessons` (line 6) does not list the slug. Steps appends
  `"entropy-cross-entropy-kl"` to the set; the set's order carries no meaning to
  `isPlateLesson`, so it goes at the end. `registry.tsx` already routes the slug — no
  second edit.
- **Old files — verified no-op.** After P67 the folder holds `Scene.tsx`, `model.ts`,
  `model.test.ts`, `checks.ts`, `checks.test.ts`, the four `draw-*` modules and their
  tests, plus this card's `finish.test.ts`. There is no `form.ts` (P60 deleted it after
  its grep proved the old Scene was the only importer) and there never was a `data.ts`
  here. Nothing to delete.

## Interface — `finish.test.ts`

- Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`) — all DOM-free, so
  the test runs in the default node environment: no jsdom docblock, no canvas.
- **What it pins**, three facts the slice's own tests cannot:
  - the lesson *stands as a plate* — `isPlateLesson("entropy-cross-entropy-kl")` is true,
    which is what routes the page to the plate layout around this scene;
  - the folder hangs together — the model's six functions and `checkMet` all answer from
    one import each, over the five crops and the 0.001 floor;
  - the design's numbers hold *end to end* — the level grain reads log₂ 5 on the
    unavoidable slat; the brim lands at exactly 0.996 with H under the 0.05 slack; the
    pour shuts the gap (KL(p, p) = 0 and H(p, p) = H(p)); and at brim-full truth the paid
    slat reads one slate's number within a tenth of a bit — the printer's 0.0087 corner —
    with step four's gate answering true from state alone, no seen flag to raise.
- No scene edit: the finish card changes no drawing, so there is no behaviour checklist —
  the refit, focus-leave and invalidate questions were settled in P63–P67.

## Tests (copy exactly)

`src/viz/probability/entropy-cross-entropy-kl/finish.test.ts`, in full:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { crossEntropy, CROPS, entropy, FLOOR, kl, perplexity, setProbability, surprisal } from "./model";
import { checkMet, type Seen } from "./checks";

const U = [0.2, 0.2, 0.2, 0.2, 0.2];      // level grain: five equal sacks
const P = [0.45, 0.25, 0.2, 0.07, 0.03];  // today's truth row — the story starts here
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];  // the lopsided belief row

describe("entropy-cross-entropy-kl finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("entropy-cross-entropy-kl")).toBe(true);
  });

  it("the folder hangs together: the model and the four gates all answer", () => {
    expect(typeof surprisal).toBe("function");
    expect(typeof entropy).toBe("function");
    expect(typeof crossEntropy).toBe("function");
    expect(typeof kl).toBe("function");
    expect(typeof perplexity).toBe("function");
    expect(typeof setProbability).toBe("function");
    expect(typeof checkMet).toBe("function");
    expect(CROPS).toEqual(["wheat", "barley", "oats", "rye", "beans"]);
    expect(FLOOR).toBe(0.001);
  });

  it("the design's numbers hold end to end", () => {
    // The level slat: five equal sacks cost log₂ 5 — step two's reading.
    expect(entropy(U)).toBeCloseTo(Math.log2(5), 12);
    // The brim: wheat hauled to the top of its band, exactly 1 − 4·FLOOR, and the slat
    // reads ≈ zero within the 0.05 slack.
    const brimmed = setProbability(U, 0, 1);
    expect(brimmed[0]).toBe(0.996);
    expect(entropy(brimmed)).toBeLessThan(0.05);
    // The pour: the truth lands in the belief whole and the gap shuts to zero —
    // H(p, p) is H(p), to a double's breath.
    expect(kl(P, P)).toBe(0);
    expect(crossEntropy(P, P)).toBeCloseTo(entropy(P), 12);
    // Step four's collapse: at brim-full truth the paid slat reads one slate's number
    // within a tenth of a bit — the printer's 0.0087 corner with a lopsided q — and the
    // gate answers true from state alone, no seen flag to raise.
    expect(crossEntropy(brimmed, Q50) - surprisal(Q50)[0]).toBeCloseTo(0.0087, 3);
    const none: Seen = { qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false };
    expect(checkMet({ step: 3, controls: { p: brimmed, q: Q50 }, seen: none })).toBe(true);
  });
});
```

## Steps

1. Verify the two contract actions against the tree as it stands after P67, and record
   the evidence in the report: `grep -n "entropy-cross-entropy-kl" src/viz/plate-lessons.ts`
   shows the slug absent — add `"entropy-cross-entropy-kl"` to the `plateLessons` set at
   its end; the lesson folder holds no `form.ts` or `data.ts`, and no importer of `./form`
   exists in this lesson — no deletion. If either has drifted, act per the plan's words
   (register; grep for importers, then delete only when none remain) and add what you did
   to the Files section.
2. Create `finish.test.ts` exactly as above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/finish.test.ts` — green:
   the lesson stands as a plate, and the whole story — level grain, brim, pour, collapse —
   answers in one pass under the design's numbers.
3. Run the check below through to the build — the slice compiles, lints and ships as one
   page. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl && npm run build

COMMIT: feat(entropy): the finish gate — the lesson stands as a plate, whole and numbered
