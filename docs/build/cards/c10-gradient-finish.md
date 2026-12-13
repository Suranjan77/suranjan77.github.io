# Card C10: the finish gate — gradients stand as a plate

Owner: qwen. Depends on: C9.

## Goal

The gradient slice is complete: model, checks, lesson text, scene frame and every drawn
element are in place. This card pins what a finish owns — that `"gradients"` stands in
the plate registry (registration is real work here: the slug is not in the set today)
and the folder hangs together end to end under the design's own numbers — with one
`finish.test.ts`, then runs the lesson's full check through `npm run build`. The
old-file contract action verifies as a no-op because C1 already deleted `form.ts`;
Steps records the evidence and keeps the conditional branch should anything have drifted.

## Read

- `docs/superpowers/plans/2026-12-10-lesson-compositions.md` lines 254–256 — what every
  lesson's finish card owns: register the slug if new; delete `form.ts` and `data.ts`
  after a grep shows no other importer.
- `src/viz/plate-lessons.ts` lines 1–8 — the registry: line 6 lists nine plate slugs and
  `"gradients"` is not among them. This card's registration is real work, unlike P11's
  no-op.
- `src/viz/registry.tsx` line 26 — the page routes `dynamic(() =>
  import("./calculus/gradients/Scene"), { ssr: false })`: C4's default export must
  survive (its own tests pin it; this card adds no scene code, so the build is what
  compiles and ships it).
- `docs/build/cards/c1-gradient-model.md` — `f`, `grad`, `climb`, `WINDOW`, `CAP`: the
  landmarks the finish test re-checks (summit f = 4, pit f = −4, both flat; ∇f(0,0) =
  [3, −3] standing over CAP = 2).
- `docs/build/cards/c2-gradient-checks.md` lines 121–127 — `START`: five step starts,
  the last at the origin `{ x: 0, y: 0 }`. The finish test pins the slice holds five steps.

## Files

- Create: `src/viz/calculus/gradients/finish.test.ts`
- Modify: `src/viz/plate-lessons.ts` (add `"gradients"` to the set — real work; Step 2)

## The two contract actions — one real, one a verified no-op

- **Registration.** Real work. `src/viz/plate-lessons.ts` line 6 does not list
  `"gradients"` today; Step 2 adds it to the set, making ten plate slugs. No card in
  this slice removes it again, so after C10 the registry stands as written.
- **Old files.** The lesson folder holds `Scene.tsx`, `model.ts`, `model.test.ts`,
  `checks.ts`, `checks.test.ts` — plus what C5–C9 add (the five `draw-*` modules and
  their tests, `sheet.ts`) — and `form.ts` is already gone: C1's Files line deleted it
  because it imported six exports the new model killed. There is no `data.ts` in this
  folder; a grep across `src` finds every surviving `./form` importer belongs to another
  lesson. Nothing to delete — Step 2 verifies both facts and records the evidence.

## Interface — `finish.test.ts`

- Pure imports only (`@/viz/plate-lessons`, `./model`, `./checks`) — all DOM-free, so
  the test runs in the default node environment: no jsdom docblock, no canvas.
- **What it pins**, three facts the slice's own tests cannot:
  - the lesson *stands as a plate* — `isPlateLesson("gradients")` is true, which is what
    routes the page to this scene;
  - the folder hangs together — the model's three functions, `START`'s five steps and
    `checkMet` all answer from one import each;
  - the design's numbers hold *end to end* — the summit at 4 and the pit at −4 both
    standing flat, the origin's exact ∇f over the needle's cap, and every arrival pin
    inside the drawn window: one pass across C1's model and C2's starts, repeating no
    single file's own assertions.
- No scene edit: the finish card changes no drawing, so there is no behaviour checklist —
  the refit, focus-leave and invalidate questions were settled in C4–C9.

## Tests (copy exactly)

`src/viz/calculus/gradients/finish.test.ts`, in full:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { CAP, WINDOW, climb, f, grad } from "./model";
import { START, checkMet } from "./checks";

describe("gradients finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("gradients")).toBe(true);
  });

  it("the folder hangs together: the model, the checks and the five steps all answer", () => {
    expect(typeof f).toBe("function");
    expect(typeof grad).toBe("function");
    expect(typeof climb).toBe("function");
    expect(START).toHaveLength(5);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's numbers hold end to end", () => {
    expect(f(1, -1)).toBeCloseTo(4, 12); // the summit stands at 4 — C1's own number
    expect(f(-1, 1)).toBeCloseTo(-4, 12); // and the pit at -4
    expect(Math.hypot(...grad(1, -1))).toBeLessThan(1e-12); // both stand flat — the needle's dot country (C9)
    expect(grad(0, 0)).toEqual([3, -3]); // ∇f at the origin is exact to the double
    expect(Math.hypot(...grad(0, 0))).toBeGreaterThan(CAP); // √18 ≈ 4.24 over the cap of 2 — C9's needle caps here
    for (const s of START) { // every arrival state stands inside the drawn window — the sheet holds every pin
      expect(s.pin.x).toBeGreaterThanOrEqual(WINDOW.x0);
      expect(s.pin.x).toBeLessThanOrEqual(WINDOW.x1);
      expect(s.pin.y).toBeGreaterThanOrEqual(WINDOW.y0);
      expect(s.pin.y).toBeLessThanOrEqual(WINDOW.y1);
    }
  });
});
```

Why these numbers: the summit and pit are the design's own landmarks and their
arithmetic is exact in doubles — every term at (1, −1) and (−1, 1) is an integer, so f
lands on 4 and −4 without noise; twelve decimals match C1's own assertion. Both stand
flat to better than 1e-12 — the country where C9's needle draws no line and the dot
stands instead — so that check ties C1's model to C9's gate in one line. At the origin
the gradient components are exactly [3, −3] (−3·0 + 3 and 3·0 − 3, true equalities), and
√18 ≈ 4.243 stands over CAP = 2 — C9's cap fires precisely at this pin, which is why its
needle there reads the full 52 px. The window loop is the one fact no slice test owns:
C2 pins the five arrival coordinates as literals, C1 defines `WINDOW`, and only this
pass joins them, proving the sheet holds every pin a step begins on — idx0's (−1, −0.8)
converts to ≈ (435, 701) inside the map rect, and the last stands at the origin dead
centre. The imports are pure — `plate-lessons` is a Set lookup, model and checks are
arithmetic — so the suite runs in the default node environment with no canvas.

## Steps

1. Create `finish.test.ts` exactly as above. Run
   `npx vitest run src/viz/calculus/gradients/finish.test.ts` — one test is red: the
   lesson does not stand as a plate, because `"gradients"` is not in the registry yet.
   The other two are green already — the folder hangs together and the numbers hold.
2. Register the slug: add `"gradients"` to the set on line 6 of
   `src/viz/plate-lessons.ts`, appended after `"lln-and-clt"`. Then verify the old-file
   contract action and record both pieces of evidence in the report: list the lesson
   folder — no `form.ts` (C1 deleted it) and no `data.ts`; grep across `src` for
   importers of the gradients form — none. If either has drifted, act per the plan's
   words (add the slug if missing; grep for importers, then delete only when none
   remain) and add what you did to the Files section. Rerun the test — green: the lesson
   stands as a plate, and the whole design — summit, pit, cap, window — answers in one pass.
3. Run the check below through to the build — the slice compiles, lints and ships as one
   page. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients src/viz/plate-lessons.ts && npm run build

COMMIT: feat(gradients): the finish gate — the lesson stands as a plate, whole and numbered