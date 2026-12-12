# Card P11: the finish gate — Bayes stands as a plate

Owner: qwen. Depends on: P10.

## Goal

The Bayes slice is complete: model, checks, lesson text, scene frame and every drawn
element are in place. This card pins what a finish owns — that `"bayes-rule"` stands in
the plate registry and the folder hangs together end to end under the design's own
numbers — with one `finish.test.ts`, then runs the lesson's full check through
`npm run build`. The two contract actions (registering the slug, deleting the old
`form.ts`/`data.ts`) verify as no-ops on the current tree; the card records the evidence
and keeps the conditional branch in Steps should anything have drifted.

## Read

- `docs/superpowers/plans/2026-12-10-lesson-compositions.md` lines 254–256 — what every
  lesson's finish card owns: register the slug if new; delete `form.ts` and `data.ts`
  after a grep shows no other importer.
- `src/viz/plate-lessons.ts` lines 1–8 — the registry: `"bayes-rule"` is already on
  line 6, among the nine plate slugs. The registration is a no-op; Steps keeps the
  branch.
- `docs/build/cards/p1-bayes-model.md` lines 40–79 — the model's exports and rounding:
  `town`, `sift`, `posterior`, and the numbers the finish test re-checks end to end
  (10 ill at 1 in 100; 9 + 50 through; 8 of 11 on the second pass; posterior ≈ 0.1538).
- `docs/build/cards/p2-bayes-checks.md` lines 42–63 — `START`: six step starts, the last
  `{ wheel: 0.01, town: "cart" }`. The finish test pins the slice holds six steps.

## Files

- Create: `src/viz/probability/bayes-rule/finish.test.ts`

No Modify or Delete lines: both contract actions verify as no-ops below, and a Files
line for a path that does not exist is not honest — the Files section lists exactly
what the runner commits. If Steps finds drift, it acts per the plan's words and then
lists what it did here.

## The two contract actions — verified no-ops

- **Registration.** `src/viz/plate-lessons.ts` line 6 already lists `"bayes-rule"`;
  there is nothing to add. No card in this slice removes it, so the registry stands
  as it is today.
- **Old files.** The lesson folder holds `Scene.tsx`, `model.ts`, `model.test.ts`,
  `checks.ts`, `checks.test.ts` — plus what P3–P10 add (the six `draw-*` modules and
  their tests). There is no `form.ts` and no `data.ts` here; a grep across `src` finds
  every surviving `./form` importer belongs to another lesson. Nothing to delete.

## Interface — `finish.test.ts`

- Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`) — all DOM-free, so
  the test runs in the default node environment: no jsdom docblock, no canvas.
- **What it pins**, three facts the slice's own tests cannot:
  - the lesson *stands as a plate* — `isPlateLesson("bayes-rule")` is true, which is
    what routes the page to this scene;
  - the folder hangs together — the model's three functions, `START`'s six steps and
    `checkMet` all answer from one import each;
  - the design's numbers hold *end to end* — the town at 1 in 100 (10 ill), the first
    test (9 + 50 through), the cart's fifty-nine re-sifted (8 of 11), and the posterior
    (≈ 0.1538) — one pass through the whole story, mirroring P1's own assertions.
- No scene edit: the finish card changes no drawing, so there is no behaviour
  checklist — the refit, focus-leave and invalidate questions were settled in P4–P10.

## Tests (copy exactly)

`src/viz/probability/bayes-rule/finish.test.ts`, in full:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { posterior, sift, town } from "./model";
import { START, checkMet } from "./checks";

describe("bayes-rule finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("bayes-rule")).toBe(true);
  });

  it("the folder hangs together: the model, the checks and the six steps all answer", () => {
    expect(typeof town).toBe("function");
    expect(typeof sift).toBe("function");
    expect(typeof posterior).toBe("function");
    expect(START).toHaveLength(6);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's numbers hold end to end", () => {
    const t = town(0.01); // 1 in 100 — ten ill of a thousand
    expect(t.ill).toBe(10);
    const s = sift(t.lots); // the first test at its defaults: nine ill and fifty well through
    expect(s.ill).toBe(9);
    expect(s.well).toBe(50);
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(0.1538, 3);
    const survivors = t.lots.filter((_, i) => s.inCart[i]); // the cart's fifty-nine
    const second = sift(survivors); // tested again: nine × 0.9 → 8, fifty × 0.05 → 3
    expect(second.ill).toBe(8);
    expect(second.well).toBe(3);
  });
});
```

## Steps

1. Verify the two contract actions against the tree as it stands after P10, and record
   the evidence in the report: `grep -n "bayes-rule" src/viz/plate-lessons.ts` shows the
   slug on line 6 — no registration; the lesson folder holds no `form.ts` or `data.ts`,
   and no importer of either exists in this lesson — no deletion. If either has
   drifted, act per the plan's words (add the slug to the set; grep for importers, then
   delete only when none remain) and add what you did to the Files section.
2. Create `finish.test.ts` exactly as above. Run
    `npx vitest run src/viz/probability/bayes-rule/finish.test.ts` — green: the lesson
    stands as a plate, and the whole story — town, first test, second test, posterior —
    answers in one pass under the design's numbers.
3. Run the check below through to the build — the slice compiles, lints and ships as
    one page. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule && npm run build

COMMIT: feat(bayes): the finish gate — the lesson stands as a plate, whole and numbered