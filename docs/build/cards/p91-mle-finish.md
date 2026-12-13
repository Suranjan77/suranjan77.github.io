# Card P91: the finish gate — maximum likelihood stands as a plate

Owner: qwen. Depends on: P90.

## Goal

The MLE slice is complete: model, checks, lesson text, scene frame and every drawn element are in
place. This card pins what a finish owns — that `"maximum-likelihood"` stands in the plate registry
and the folder hangs together end to end under the design's own numbers — with one `finish.test.ts`,
then runs the lesson's full check through `npm run build`. Both contract actions are real work here,
unlike P11 where both verified as no-ops: the slug is not in the registry today (C10 and P68 each
added theirs before this), and `form.ts` still exists with its last importer removed by P83's scene
replacement. Steps records the evidence and keeps the conditional branch should anything have
drifted.

## Read

- `docs/superpowers/plans/2026-12-10-lesson-compositions.md` lines 254–256 — what every lesson's
  finish card owns: register the slug in `src/viz/plate-lessons.ts` if it is new; delete the
  lesson's `form.ts` and `data.ts` after a grep shows no other importer.
- `src/viz/plate-lessons.ts` lines 1–8 — the registry: line 6 lists nine plate slugs and
  `"maximum-likelihood"` is not among them. This card's registration is real work, the same kind of
  action C10 (`"gradients"`) and P68 (`"entropy-cross-entropy-kl"`) performed before this slice ran.
- `src/viz/registry.tsx` line 19 — the page routes `dynamic(() =>
  import("./probability/maximum-likelihood/Scene"), { ssr: false, loading })`: P83's default export
  must survive (its own tests pin it; this card adds no scene code, so the build is what compiles
  and ships it).
- `src/viz/hud.ts` line 25 — the slug also stands in the old lesson list. Coexistence is expected:
  `"bayes-rule"` sits in both lists today, and Z2a removes the hud world after every finish card has
  run. Not this card's action; recorded so the report does not mistake it for drift.
- `docs/build/cards/p80-mle-model.md` — the exports (`TRUE_MU`, `TRUE_SIGMA`, `makeData`,
  `logDensity`, `logLikelihood`, `mle`, `gradient`, `averageNll`, `nllGrid`) and the recorded
  landmarks: the fixture's mean at seed 3 is ≈ 1.066 with its n-denominator spread ≈ 0.691, and the
  sack day pulls the estimate to ≈ (1.252, 1.037).
- `docs/build/cards/p81-mle-checks.md` — `START` = `{ mu: 1, meshIndex: 1, outlier: false }`,
  `MESHES` of five detents, and `checkMet({ step, controls, settled, seen })`.
- `docs/build/cards/p83-mle-scene-frame.md` line 37 — "Modify: Scene.tsx (replace stub)": the
  replacement removes the stub's `import { MleLightForm … } from "./form"`, so at this card's run
  the folder holds no importer of `./form`. Its pinned bellows landing (1.0405, 0.6931) is cited in
  the tests below, not recomputed — the step maths is scene-owned (P89's record).

## Files

- Create: `src/viz/probability/maximum-likelihood/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (add `"maximum-likelihood"` to the set — real work; Step 2)
- Delete: `src/viz/probability/maximum-likelihood/form.ts` (real work after the grep — Step 2)

No `data.ts` exists in this folder, and none of the slice's cards create one. If Steps finds drift,
it acts per the plan's words and then lists what it did here.

## The two contract actions — both real

- **Registration.** Real work. `src/viz/plate-lessons.ts` line 6 does not list
  `"maximum-likelihood"` today; Step 2 appends it to the end of the set. No card in this slice
  removes it again, so after P91 the registry stands as written — one slug more than the day the
  card runs (C10's and P68's additions precede it in run order).
- **Old files.** `form.ts` exists today, and its only importer is the old stub `Scene.tsx` line 8
  (`MleLightForm`, `MleLightState`) — P83's replacement removes that import, so by this card's run
  the grep finds no importer anywhere in `src`: none inside the lesson folder (the folder holds
  `Scene.tsx`, `model.ts` + tests, `checks.ts` + tests, `finish.test.ts`, and the slice's seven
  `draw-*` modules with their tests) and none outside it. Step 2 verifies both facts, records the
  evidence, then deletes `form.ts`. There is no `data.ts` here. If either fact has drifted, act per
  the plan's words (add the slug if missing; grep for importers, then delete only when none remain)
  and add what was done to the Files section.

## Interface — `finish.test.ts`

- Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`) — all DOM-free, so the test runs
  in the default node environment: no jsdom docblock, no canvas.
- **What it pins**, three facts the slice's own tests cannot:
  - the lesson *stands as a plate* — `isPlateLesson("maximum-likelihood")` is true, which is what
    routes the page to this scene;
  - the folder hangs together — the model's functions, `checkMet`, the rack's five meshes and the
    arrival state all answer from one import each;
  - the design's numbers hold *end to end* — the carve near mid-rail, START standing just short of
    it with the gradient pointing downhill (P83's pinned landing cited), and the sack day pulling
    both parameters (design lines 439, 442–443) — one pass across P80's model and P81's starts,
    joining facts no single file owns.
- No scene edit: the finish card changes no drawing, so there is no behaviour checklist — the refit,
  focus-leave and invalidate questions were settled in P83–P90.

## Tests (copy exactly)

`src/viz/probability/maximum-likelihood/finish.test.ts`, in full:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { gradient, makeData, mle } from "./model";
import { MESHES, START, checkMet } from "./checks";

describe("maximum-likelihood finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("maximum-likelihood")).toBe(true);
  });

  it("the folder hangs together: the model, the checks and the rack all answer", () => {
    expect(typeof makeData).toBe("function");
    expect(typeof mle).toBe("function");
    expect(typeof gradient).toBe("function");
    expect(typeof checkMet).toBe("function");
    expect(MESHES).toHaveLength(5);                       // five meshes hang on the rack (P81, P85)
    expect(START.meshIndex).toBeLessThan(MESHES.length);  // the arrival hangs a real mesh
  });

  it("the design's numbers hold end to end", () => {
    const xs = makeData(18, 3);             // the plate's fixture: eighteen honest heaps (P80)
    expect(xs).toHaveLength(18);
    const clean = mle(xs);
    expect(clean.mu).toBeCloseTo(1.07, 2);       // the carve stands near mid-rail — ≈ 1.066 (P80's printer)
    expect(clean.sigma).toBeCloseTo(0.69, 2);    // and its spread ≈ 0.691
    expect(START.mu).toBeLessThan(clean.mu);     // START sits just short of the carve — mid-rail, not yet arrived
    const [gm, gs] = gradient(xs, START.mu, MESHES[START.meshIndex]);
    expect(gm).toBeLessThan(0);               // from START one press rolls μ up and σ down —
    expect(gs).toBeGreaterThan(0);            // P83's pinned landing (1.0405, 0.6931), cited not recomputed
    const dirty = mle(makeData(18, 3, true)); // eighteen heaps and the sack — nineteen points (line 441)
    expect(dirty.mu).toBeGreaterThan(clean.mu);       // the centre slides toward 4.6 (line 442)…
    expect(dirty.sigma).toBeGreaterThan(clean.sigma); // … and the mesh coarsens to cover it
  });
});
```

## Why these numbers

- **The landmarks at two decimals.** P80's printer recorded the fixture's mean ≈ 1.066 and spread
  ≈ 0.691; the pins here hold them at 1.07/0.69 to two decimals, leaving room for the third digit
  the card only records. They are the design's own numbers — the carve the star rests on (line 440)
  — so the finish re-checks them against a fresh `mle` call rather than trusting a stored literal.
- **START joins checks to model.** P81 pins `{ mu: 1, … }` as literals and P80 pins the fixture's
  mean only within (−0.5, 2.5); nothing else proves START stands *near* the carve. `START.mu <
  clean.mu` is that proof — mid-rail, just short of arrival — and it is why step 1 begins where it
  does.
- **The gradient's signs at START are the join.** P80 pins zero gradient at the MLE and finite
  differences elsewhere; P83 pins the scene's landing (1.0405, 0.6931) from its own clipped step
  maths. The signs `gm < 0`, `gs > 0` at `(START.mu, MESHES[START.meshIndex])` are what make that
  landing move μ up and σ down (finite differences over the mean NLL on the fixture: −0.135 and
  +0.023 — measured for this card; descent subtracts, P80's convention) — this suite pins the signs
  and cites the landing, never copying the scene's arithmetic (P89's record on scene-owned maths).
- **The stray sack pulls both parameters.** Design line 441 names step 4's challenge ("Weigh the
  day's heaps and the stray sack") and lines 442–443 what changes: "the centre slides toward 4.6 and
  the mesh coarsens to cover it". The pin is at model-fixture scale — eighteen honest heaps plus the
  sack, nineteen points (`makeData(18, 3, true)`) — where the pulled MLE lands (1.252105,
  1.036952): μ up by ≈ 0.186 and σ by ≈ 0.346, both `>` pins comfortably true (the printer re-run
  for this card). The lever's second option also adds ten honest heaps — that is P84's yard business,
  whose twenty-nine-point day lands at (1.126552, 0.921967), cited in P81 and P87; the finish suite
  pins the single-sack pull, not the yard's wider join.
- **The imports are pure** — `plate-lessons` is a Set lookup; model and checks are arithmetic — so
  the suite runs in the default node environment with no canvas, and the build below is what
  compiles and ships the scene and the registry (no new dependencies).

## Steps

1. Create `finish.test.ts` exactly as above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/finish.test.ts` — one test is red: the
   lesson does not stand as a plate, because `"maximum-likelihood"` is not in the registry yet. The
   other two are green already — the folder hangs together and the numbers hold.
2. Register the slug: append `"maximum-likelihood"` to the end of the set on line 6 of
   `src/viz/plate-lessons.ts`. Then verify the old-file contract action and record both pieces of
   evidence in the report: grep across `src` for importers of the lesson's form — none inside the
   folder (P83's replacement removed the stub's import) and none outside it — then delete
   `form.ts`; list the folder to confirm there is no `data.ts`. If either fact has drifted, act per
   the plan's words and add what was done to the Files section. Rerun the test — green: the lesson
   stands as a plate, and the whole design — carve, gradient direction, sack pull — answers in one
   pass.
3. Run the check below through to the build — the slice compiles, lints and ships as one page. Then
   write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood src/viz/plate-lessons.ts && npm run build

COMMIT: feat(viz): the finish gate — the lesson stands as a plate, whole and numbered
