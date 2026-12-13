# Card O3: local-search lesson text — survey sheet, lanterns and oil ledger

Owner: qwen. Depends on: O2.

## Goal

Update the `landscapes-and-local-search` entry in
`src/content/curriculum/lessons/optimisation.ts` so its `interaction` and both steps'
`prompt` and `observe` describe the new climber-in-the-fog survey sheet: climbers with
lanterns walking contours by feel, chalk tracks with refused uphill steps, the oil ledger
splitting 180 measures across one to eight expeditions, the mode lever, and the dashed
global ring. Keep `title`, `question`, `summary`, `maths`, `assumptions`, `references`,
`tags`, `inAI`, `minutes`, `prerequisites`, `status`, `phase`, and both step `title`s
untouched.

## Read

- `src/content/curriculum/lessons/optimisation.ts` lines 6–32 — the
  `landscapes-and-local-search` lesson object.
- `docs/lessons/optimisation.md` lines 28–112 — Subject, Composition, Control, Steps.
- `docs/build/cards/o1-landscapes-model.md` — pinned numbers (180 measures, seed 7 traps 1
  climber; 8 expeditions find the pit on expedition 6 at measure 112).

## Files

- Modify: `src/content/curriculum/lessons/optimisation.ts` (only the
  `landscapes-and-local-search` entry's `interaction`, and steps 0–1 `prompt` and `observe`)
- Create: `src/content/curriculum/landscapes-lesson.test.ts`

## Interface

Plain reader-facing words only — no forbidden vocabulary (`plate`, `engraving`, `ink`,
`wash`, `roundel`, `station`, `ruler`, `mark`, `burnish`, `observation`, roman numerals).

Exact replacements in `src/content/curriculum/lessons/optimisation.ts` for slug
`"landscapes-and-local-search"`:

- `interaction`:
```ts
    interaction:
      "Send one to eight lantern expeditions across a fogbound relief survey under a shared 180-measure oil ledger, comparing the blind walk against the feeling walk.",
```

- Step 1 (`title` stays `"One climber gets trapped"`):
```ts
      {
        title: "One climber gets trapped",
        prompt: "Send the single climber and follow its chalk.",
        observe:
          "Every accepted step lands lower, so the chalk track only deepens until the nearest shallow basin holds it; every way out is a refused uphill step, and the ledger spends the rest of the 180 oil measures circling its floor.",
      },
```

- Step 2 (`title` stays `"Restarts find the global pit"`):
```ts
      {
        title: "Restarts find the global pit",
        prompt: "Raise the expeditions lever to 8 and send them.",
        observe:
          "The 180 oil measures divide eight ways — shorter tracks from separate bivouacs — until one lantern crosses into the dashed ring at the deepest basin and the ledger records that expedition and measure.",
      },
```

## Tests (copy exactly)

Create `src/content/curriculum/landscapes-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("landscapes-and-local-search")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("landscapes-and-local-search lesson text", () => {
  it("uses plain reader-facing words with no forbidden vocabulary", () => {
    expect(everyString).not.toMatch(
      /plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation|webgl|slider/i,
    );
  });

  it("names the survey, lantern, chalk, oil ledger and dashed ring", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["lantern", "chalk", "ledger", "oil", "basin", "ring", "expedition"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the two challenges and preserves both step titles", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "One climber gets trapped",
      "Restarts find the global pit",
    ]);
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Send the single climber and follow its chalk.",
      "Raise the expeditions lever to 8 and send them.",
    ]);
  });

  it("preserves the opening question and mathematical assumption", () => {
    expect(lesson.question).toBe("How do you search when you cannot see the slope?");
    expect(lesson.assumptions).toEqual([
      "Fixed budget of 180 function evaluations split evenly across restarts.",
    ]);
  });
});
```

## Steps

1. Create `src/content/curriculum/landscapes-lesson.test.ts`. Run vitest — red on the old copy.
2. Update only the `landscapes-and-local-search` entry's `interaction`, `steps[0].prompt`,
   `steps[0].observe`, `steps[1].prompt`, and `steps[1].observe` in
   `src/content/curriculum/lessons/optimisation.ts`.
3. Run CHECK below.

CHECK: npx vitest run src/content/curriculum/landscapes-lesson.test.ts && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell local-search lesson in climber-and-lantern words
