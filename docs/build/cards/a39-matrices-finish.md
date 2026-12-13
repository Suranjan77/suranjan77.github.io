# Card A39: the finish gate — matrices-as-transformations stands complete

Owner: qwen. Depends on: A31, A32, A38.

## Goal

Close out the `matrices-as-transformations` slice: verify `"matrices-as-transformations"` is
already registered in `src/viz/plate-lessons.ts` (NO-OP — it is one of the nine original plate
lessons), grep `src/` to confirm `data.ts` and `data.test.ts` have no remaining importers and
delete both, add `finish.test.ts` pinning the end-to-end join across `plate-lessons`, `model`,
and `checks`, and run the full test suite, typecheck, lint, and `npm run build`.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"matrices-as-transformations"` is already on line 6 (registration is a NO-OP).
- `src/viz/registry.tsx` line 22 — dynamic import of `./linear-algebra/matrices-as-transformations/Scene`.
- `docs/build/cards/a30-matrices-model.md` — A30 already deleted `form.ts` and `form.test.ts` and left `data.ts` / `data.test.ts` for this card.
- `docs/build/cards/p91-mle-finish.md` — house pattern for `finish.test.ts`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/finish.test.ts`
- Delete: `src/viz/linear-algebra/matrices-as-transformations/data.ts` (zero remaining importers after grep)
- Delete: `src/viz/linear-algebra/matrices-as-transformations/data.test.ts` (tests the deleted `data.ts`)

Registration in `src/viz/plate-lessons.ts` is a documented NO-OP (slug already present).

## Interface — `finish.test.ts`

Pure node-environment test (no jsdom, no DOM) pinning:
1. `isPlateLesson("matrices-as-transformations")` is `true`.
2. `START` has 6 entries, `checkMet` is a function, and `restsOn` is absent.
3. End-to-end design numbers: `det3(STRETCH3) === 2`, `strokeDensity(FLATTENED3) === 50`, `AB !== BA` with equal determinants, and `baseFootprint(INSIDE_OUT3)` has `signedArea === -1.6` and `reversed === true`.

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { AB, BA, FLATTENED3, INSIDE_OUT3, STRETCH3, baseFootprint, det3, mv3, strokeDensity } from "./model";
import { START, checkMet } from "./checks";

describe("matrices-as-transformations finish", () => {
  it("the lesson stands registered as a plate", () => {
    expect(isPlateLesson("matrices-as-transformations")).toBe(true);
  });

  it("the folder hangs together across model and checks", () => {
    expect(START).toHaveLength(6);
    expect(typeof checkMet).toBe("function");
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false } })).toBe(false);
  });

  it("the design's numbers hold end to end", () => {
    expect(det3(STRETCH3)).toBeCloseTo(2, 12);
    expect(strokeDensity(STRETCH3)).toBeCloseTo(0.5, 12);
    expect(det3(FLATTENED3)).toBeCloseTo(0.02, 12);
    expect(strokeDensity(FLATTENED3)).toBeCloseTo(50, 10);
    expect(det3(AB)).toBeCloseTo(det3(BA), 12);
    expect(mv3(AB, [1, 1, 1])).not.toEqual(mv3(BA, [1, 1, 1]));
    const fp = baseFootprint(INSIDE_OUT3);
    expect(fp.signedArea).toBeCloseTo(-1.6, 12);
    expect(fp.reversed).toBe(true);
  });
});
```

## Steps

1. Confirm `"matrices-as-transformations"` is already present in `src/viz/plate-lessons.ts` (NO-OP).
2. Grep `src/` for `matrices-as-transformations/data` and `./data` inside the folder; confirm no importer remains outside `data.test.ts`, then delete `data.ts` and `data.test.ts`.
3. Create `finish.test.ts` verbatim.
4. Run the full CHECK below through `npm run build`.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations src/content/curriculum/matrices-lesson.test.ts src/features/lesson/LessonCodex.test.tsx && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations && npm run build
COMMIT: feat(viz): finish matrices-as-transformations cutter's bench and remove old data files
