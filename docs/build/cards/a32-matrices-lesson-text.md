# Card A32: the matrices-as-transformations lesson text — the cutter's bench

Owner: qwen. Depends on: A30.

## Goal

Update ONLY the picture-describing fields of the `matrices-as-transformations` lesson object in
`src/content/curriculum/lessons/linear-algebra.ts` (`interaction`, each step's `prompt` and
`observe`, and the figure-describing sentences in `codex`) so they describe the mason's cutter's
bench — the stone block, chisel strokes, brass settings strip, hinged order-swap cradle, and
reversed footprint plan — instead of the old slider, Fig. 2, and Fig. 3 roundel. Keep all step
`title`s, `claim`s, `summary`, `question`, `maths`, `assumptions`, and `references` untouched,
preserve `"the number of lines never changes"` and `"1/|det A|"` in `codex` (pinned by
`LessonCodex.test.tsx` and `matrices-lesson.test.ts`), and extend `matrices-lesson.test.ts` to pin
the new cutter's bench words and ban forbidden reader-facing vocabulary.

## Read

- `docs/lessons/linear-algebra.md` lines 206–289 — the cutter's bench design (Steps lines 251–275).
- `src/content/curriculum/lessons/linear-algebra.ts` lines 159–233 — current `matrices-as-transformations` lesson object.
- `src/content/curriculum/matrices-lesson.test.ts` (whole, 38 lines) — existing word-pinning tests.
- `src/features/lesson/LessonCodex.test.tsx` (whole, 17 lines) — pins `"the number of lines never changes"` in `codex`.

## Files

- Modify: `src/content/curriculum/lessons/linear-algebra.ts` (only `matrices-as-transformations`: `interaction`, steps `prompt` & `observe`, `codex`)
- Modify: `src/content/curriculum/matrices-lesson.test.ts` (keep existing assertions, add cutter's bench pins and forbidden-word check)

## Interface

Exact updated strings for `matrices-as-transformations` in `src/content/curriculum/lessons/linear-algebra.ts` (all other fields of the lesson object remain byte-for-byte unchanged):

- `interaction`:
  `"Drag the bench rail (or press [ and ]) to turn the stone block up to 50° either way; at the fifth step, flip the brass order toggle to compare turn-then-shear with shear-then-turn."`
- `steps[0]`:
  - `prompt`: `"Turn the bench a little way, then bring it back."`
  - `observe`: `"The whole stone block turned with the bench head and came back to rest. A matrix is one rule for every point, not a rule for the block alone."`
- `steps[1]`:
  - `prompt`: `"Turn the block and judge the strokes: are they denser from the side?"`
  - `observe`: `"Each layer slides over the one below, yet the chisel strokes read equally dense from every allowed angle. The volume has not changed, and det A = 1.00 stands beside the strip."`
- `steps[2]`:
  - `prompt`: `"Turn the block and compare its strokes with the shear's."`
  - `observe`: `"The same chisel strokes spread across twice the space, so the block looks lighter and det A = 2.00 reads beside the strip."`
- `steps[3]`:
  - `prompt`: `"Turn the slab and look for the lost depth."`
  - `observe`: `"Nearly all the volume is gone (det A = 0.02). The strokes crowd together, the slab darkens, and no turning of the bench can recover the depth."`
- `steps[4]`:
  - `prompt`: `"Flip the order toggle and compare where the two solids land."`
  - `observe`: `"Turn-then-shear and shear-then-turn place the block differently in their two cradles, though both keep the same volume."`
- `steps[5]`:
  - `prompt`: `"Turn the solid to see its far side."`
  - `observe`: `"The far faces come round in red, and the small plan beside the bench shows the reversed footprint: orientation itself has turned over."`
- `codex` (three paragraphs — preserves `"the number of lines never changes"` and `"1/|det A|"`):
  1. `"A 3×3 matrix A is a rule that sends every point of space to another: the unit cube goes to the solid whose edges are the columns of A. Its volume is multiplied by the determinant, det A. When det A is less than one the stone block is squeezed, at zero it is flattened into a slab, and below zero it is turned inside out."`
  2. `"The chisel strokes are carved in the block's own space and carried along with the solid, so the number of lines never changes: when the volume grows the same strokes spread out, and when it shrinks they crowd together and darken. The density of strokes per unit of volume is 1/|det A| times its value in the rigid cube."`
  3. `"Exact. The matrices, the determinant beside the front strip, the two order cradles and the reversed footprint plan are computed, not drawn by eye. The bench turns at most 50° either way under a fixed camera so no face is hidden for good."`

Notice: zero forbidden words (`plate`, `engraving`, `ink`, `wash`, `roundel`, `station`, `ruler`, `mark`, `burnish`, `observation`, roman numerals) in any updated string!

## Tests (copy exactly)

Replace `src/content/curriculum/matrices-lesson.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("matrices-as-transformations")!;
const everyString = JSON.stringify([lesson.summary, lesson.interaction, lesson.tags, lesson.maths, lesson.steps, lesson.assumptions, lesson.codex]);
const rewrittenText = JSON.stringify([
  lesson.interaction,
  lesson.steps!.map((s) => [s.prompt, s.observe]),
  lesson.codex,
]);

describe("matrices lesson — describes the cutter's bench", () => {
  it("has no vocabulary from the old optical bench, readout neuron, or old Fig. 2/3 layout", () => {
    expect(everyString).not.toMatch(/star|lens|caustic|cyan|coral|brightness|neuron|optic/i);
    expect(rewrittenText).not.toMatch(/Fig\. 2|Fig\. 3|fifth state|roundel|ruler|engraving|\bplate\b|\bink\b|\bwash\b|burnish/i);
  });

  it("names the cutter's bench, chisel strokes, cradles and footprint plan", () => {
    expect(lesson.interaction).toMatch(/bench rail/i);
    expect(lesson.steps![0].prompt).toBe("Turn the bench a little way, then bring it back.");
    expect(lesson.steps![3].prompt).toBe("Turn the slab and look for the lost depth.");
    expect(lesson.steps![4].observe).toMatch(/cradles/i);
    expect(lesson.steps![5].observe).toMatch(/footprint/i);
  });

  it("has six steps, each with a prompt, an observation and a claim", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
      expect(s.claim?.length).toBeGreaterThan(10);
    }
  });

  it("preserves the step titles", () => {
    expect(lesson.steps![1].title).toBe("A shear keeps the volume");
    expect(lesson.steps![5].title).toBe("Below zero, the solid turns inside out");
    expect(lesson.steps![2].title).toBe("Volume is the determinant");
  });

  it("states line density ∝ 1/|det A| and the 3×3 columns", () => {
    const tex = lesson.maths!.map((m) => m.label + m.tex).join(" ");
    expect(tex).toMatch(/\\frac\{1\}\{\|\\det A\|\}/);
    expect(lesson.codex!.join(" ")).toMatch(/1\/\|det A\|/);
    expect(tex).toMatch(/a_\{33\}|\hat k/);
  });

  it("carries the bench explanation as the one codex text", () => {
    expect(lesson.codex?.length).toBeGreaterThanOrEqual(3);
    expect(lesson.codex!.join(" ")).toContain("the number of lines never changes");
  });
});
```

## Steps

1. Update `src/content/curriculum/matrices-lesson.test.ts` with the file above; run vitest on it — red on the new bench pins.
2. Update ONLY `interaction`, steps `prompt`/`observe`, and `codex` of `matrices-as-transformations` in `src/content/curriculum/lessons/linear-algebra.ts`.
3. Run the CHECK below (includes `LessonCodex.test.tsx` to verify the codex pin still passes).

CHECK: npx vitest run src/content/curriculum/matrices-lesson.test.ts src/features/lesson/LessonCodex.test.tsx && npx tsc --noEmit -p . && npx eslint src/content/curriculum/lessons/linear-algebra.ts src/content/curriculum/matrices-lesson.test.ts
COMMIT: docs(curriculum): rewrite matrices-as-transformations copy for the cutter's bench
