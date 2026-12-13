# Card P22: the distributions-and-sampling lesson text — hopper, gate and ramp board

Owner: qwen. Depends on: P21.

## Goal

Update the picture-describing copy of `distributions-and-sampling` in
`src/content/curriculum/lessons/probability.ts` so it describes the mill's grain chute
(u-rule, hopper slide gate, carved ramp board, forty floor bins, Fig. 3 panel) rather
than the old slider-and-Fig.-1 plate. Rewrite only `interaction`, each step's `prompt`
and `observe`, and `codex[0]` (the figure-describing entry). Keep `title`, `claim`,
`summary`, `question`, `maths`, `assumptions`, `references`, `codex[1]`, and `codex[2]`
untouched. Add a word-pinning test `src/content/curriculum/dist-lesson.test.ts`.

## Read

- `src/content/curriculum/lessons/probability.ts` lines 6–94 — the
  `distributions-and-sampling` entry (locate by `slug: "distributions-and-sampling"`, not
  by line number, in case earlier cards edited this file).
- `docs/lessons/probability.md` lines 123–191 — the design's Subject, Composition,
  Control, and Steps 1–6 challenge lines.
- `docs/build/cards/p82-mle-lesson-text.md` (whole) — house pattern for lesson-text cards
  and word-pinning tests.

## Files

- Modify: `src/content/curriculum/lessons/probability.ts` (only the
  `distributions-and-sampling` entry: `interaction`, six `prompt`s, six `observe`s,
  `codex[0]`)
- Create: `src/content/curriculum/dist-lesson.test.ts`

## Interface — the replacements, verbatim

Plain reader-facing words only — no `plate`, `engraving`, `ink`, `wash`, `roundel`,
`station`, `ruler`, `mark`, `burnish`, `observation`, `slider`, `Fig. 1`, or roman
numerals.

**`interaction`** (replaces `"Drag the slider through six steps…"`):

```ts
    interaction:
      "Step through six steps. Evenly spaced grains wait along the vertical u-rule at the left. Hold the hopper gate to pour grain across the carved ramp board F(x) and down into the forty floor bins; hold until at least 1,000 grains have fallen at the second step. Between later steps the board is swapped for an exponential ramp and then a two-hump mixture.",
```

**Steps 1–6 `prompt` and `observe`** (all six `title`s and `claim`s stay untouched):

- Step 1 (*The rule*):
  ```ts
        prompt: "Look at the grains: every height is as likely as any other.",
        observe:
          "Evenly spaced grains rest along the vertical u-rule from 0 to 1, and the floor bins are empty. Every height between 0 and 1 is held with the same weight — the hopper's uniform supply before the gate opens.",
  ```
- Step 2 (*Falling*):
  ```ts
        prompt: "Hold the gate and watch where the grains crowd as they fall.",
        observe:
          "Hold the slide gate across the hopper's throat to pour: grains cross to the carved ramp board F(x) at their own u-height and drop from its underside into the floor bins. As n climbs toward 2,000, landings crowd under the steepest stretch of the board.",
  ```
- Step 3 (*The pile*):
  ```ts
        prompt: "Compare the pile with the density curve.",
        observe:
          "At n = 2,000 the true density curve p(x) is laid over the stippled columns and the area beneath it is shaded. The columns track the curve: tall under the steep shoulder of the board, short under the flat ends.",
  ```
- Step 4 (*Exponential*):
  ```ts
        prompt: "Find where the steep part of the new board sends the grains.",
        observe:
          "A new ramp board is cut in — steep at the left edge and flattening away to the right. Under the same pour the crowd shifts to the left and the pile thins rightward.",
  ```
- Step 5 (*Two humps*):
  ```ts
        prompt: "Find the flat stretch of the board, and the gap it leaves.",
        observe:
          "Swapped again for a mixture board with two climbs and a flat stretch between them. Few grains land under the flat stretch, leaving a visible thin gap between the two humps of the pile.",
  ```
- Step 6 (*Steep is dense*):
  ```ts
        prompt: "Read the panel: equal drops, unequal landings.",
        observe:
          "The Fig. 3 panel appears at the upper right: five equally spaced drops from a flat u-line meet a steep stretch and a flat stretch of the curve, landing at unequal gaps on the axis below. Equal drops in u become unequal landings in x, and the crowd of landings is the density.",
  ```

**`codex[0]`** (replaces the old first codex paragraph that referenced Fig. 1; `codex[1]`
and `codex[2]` stay untouched):

```ts
      "The vertical u-rule on the left holds the uniform supply of grains from 0 to 1, released through the hopper's slide gate onto the carved ramp board F(x). Each grain runs across to the board at its own u-height and drops from the board's underside into forty floor bins across the window −4 to 4, stacking into stippled columns. The last twelve grains keep their hairline paths so you can follow them; at 2,000 grains the true density p(x) is laid over the pile. Fig. 3 at the upper right shows five equally spaced drops meeting a steep and a flat stretch of the curve, with unequal landing gaps below.",
```

## Tests (copy exactly)

Create `src/content/curriculum/dist-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("distributions-and-sampling")!;
const rewritten = [
  lesson.interaction,
  lesson.codex![0],
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("distributions-and-sampling lesson text — P22", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(
      /slider|fig\.\s*1|plate|engrav|ink|wash|roundel|station|\bruler\b|\bmark\b|burnish|observation/i,
    );
  });

  it("names the hopper, gate, u-rule, ramp board and floor bins", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["hopper", "gate", "u-rule", "ramp board", "floor bins", "fig. 3"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins all six step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Look at the grains: every height is as likely as any other.",
      "Hold the gate and watch where the grains crowd as they fall.",
      "Compare the pile with the density curve.",
      "Find where the steep part of the new board sends the grains.",
      "Find the flat stretch of the board, and the gap it leaves.",
      "Read the panel: equal drops, unequal landings.",
    ]);
  });

  it("keeps all six step titles and the opening question intact", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The rule",
      "Falling",
      "The pile",
      "Exponential",
      "Two humps",
      "Steep is dense",
    ]);
    expect(lesson.question).toBe("What does it mean to draw a number from a distribution?");
  });

  it("keeps every step prompt and observe substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(20);
    }
  });
});
```

## Steps

1. Create `src/content/curriculum/dist-lesson.test.ts` exactly as above. Run
   `npx vitest run src/content/curriculum/dist-lesson.test.ts` — red on the old strings.
2. Apply the exact string replacements to `distributions-and-sampling` in
   `src/content/curriculum/lessons/probability.ts`, touching nothing else.
3. Run the CHECK below and confirm all curriculum tests, typecheck and lint pass.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): rewrite distributions-and-sampling copy for hopper and ramp board
