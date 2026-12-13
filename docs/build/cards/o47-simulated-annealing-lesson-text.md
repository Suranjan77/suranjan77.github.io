# Card O47: the simulated-annealing lesson text — cooling rail, billet, drip wheel and scale

Owner: qwen. Depends on: O46.

## Goal

Update only the picture-describing fields of the `simulated-annealing` entry in `src/content/curriculum/lessons/optimisation.ts` (`interaction`, and each step's `prompt` and `observe`) so they describe the smith's cooling bench: the double-well iron rail, glowing billet, furnace dial, water drip wheel, small hammer, brass acceptance scale with chips tray, and quench card. Keep `title`, `question`, `summary`, `maths`, `assumptions`, `references`, `tags`, `inAI`, `minutes`, `prerequisites`, `status`, and `phase` untouched. Add a word-pinning test in `src/content/curriculum/simulated-annealing-lesson.test.ts`.

## Read

- `src/content/curriculum/lessons/optimisation.ts` lines 88–114 — the `simulated-annealing` entry.
- `docs/lessons/optimisation.md` lines 288–359 — Subject, Composition, Control, and Steps.
- `docs/build/cards/p82-mle-lesson-text.md` lines 127–196 — the word-pinning test pattern.

## Files

- Modify: `src/content/curriculum/lessons/optimisation.ts` (the `simulated-annealing` entry only)
- Create: `src/content/curriculum/simulated-annealing-lesson.test.ts`

## Interface — exact replacements

Plain reader-facing words only: no "plate", "engraving", "ink", "wash", "roundel", "station", "ruler", "mark", "burnish", "observation", or roman numerals.

**`interaction`** (replaces `"Cool the thermal bath from T₀ down to 0 and watch the walker vault out of the shallow local trap into the deep global well."`):

```ts
    interaction:
      "Work the smith's cooling bench. Set the furnace dial, strike the iron rail with the small hammer to propose one step at a time, or start the water drip wheel to cool the glowing billet along the double-well groove while the brass acceptance scale weighs every uphill climb.",
```

**Step 1** (`title` stays `"Frozen in the shallow trap"`):

```ts
      {
        title: "Frozen in the shallow trap",
        prompt: "Strike the hammer twenty times at heat 0.1 and watch the acceptance scale.",
        observe:
          "With the furnace dial at 0.1, the acceptance scale barely twitches on any uphill climb. Refused climbs pile up as chips in the tray, and the cold billet stays trapped in the shallow left hollow.",
      },
```

**Step 2** (`title` stays `"Vaulting the barrier"`):

```ts
      {
        title: "Vaulting the barrier",
        prompt: "Raise the furnace dial to 1.6, start the drip wheel, and let the schedule run to the end.",
        observe:
          "White-hot, the billet takes uphill climbs the scale allows — vaulting the ridge into the deep right hollow and back again. As the drip wheel dims the heat, allowed climbs narrow until the billet settles for good in the deep right hollow.",
      },
```

## Tests (copy exactly)

`src/content/curriculum/simulated-annealing-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("simulated-annealing")!;
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("simulated-annealing lesson text", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(/thermal bath|boltzmann glow|walker|slider|webgl|canvas|plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });

  it("names the rail, billet, furnace dial, drip wheel, hammer and scale", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["rail", "billet", "furnace", "drip", "hammer", "scale", "hollow", "ridge"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the step titles and prompts", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual(["Frozen in the shallow trap", "Vaulting the barrier"]);
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Strike the hammer twenty times at heat 0.1 and watch the acceptance scale.",
      "Raise the furnace dial to 1.6, start the drip wheel, and let the schedule run to the end.",
    ]);
  });

  it("leaves the question and maths untouched", () => {
    expect(lesson.question).toBe("Why accept a step that makes things worse?");
    expect(lesson.maths).toHaveLength(2);
  });
});
```

## Steps

1. Create `src/content/curriculum/simulated-annealing-lesson.test.ts`.
2. Update only `interaction`, `steps[0].prompt`, `steps[0].observe`, `steps[1].prompt`, and `steps[1].observe` for `simulated-annealing` in `src/content/curriculum/lessons/optimisation.ts`.
3. Run CHECK.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell simulated-annealing in cooling-bench words
