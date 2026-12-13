# Card O32: the particle-swarm lesson text — hedged fields, flags and the steeple lantern

Owner: qwen. Depends on: O31.

## Goal

Update only the picture-describing fields of the `particle-swarm` entry in `src/content/curriculum/lessons/optimisation.ts` (`interaction`, and each step's `prompt` and `observe`) so they describe the flock over dusk fields, personal flags, steeple lantern, momentum lever, call horn, and sweep ledger. Keep `title`, `question`, `summary`, `maths`, `assumptions`, `references`, `tags`, `inAI`, `minutes`, `prerequisites`, `status`, and `phase` untouched. Add a word-pinning test in `src/content/curriculum/particle-swarm-lesson.test.ts`.

## Read

- `src/content/curriculum/lessons/optimisation.ts` lines 60–86 — the `particle-swarm` entry.
- `docs/lessons/optimisation.md` lines 199–271 — the design's Subject, Composition, Control, and Steps.
- `docs/build/cards/p82-mle-lesson-text.md` lines 127–196 — the word-pinning test pattern.

## Files

- Modify: `src/content/curriculum/lessons/optimisation.ts` (the `particle-swarm` entry only)
- Create: `src/content/curriculum/particle-swarm-lesson.test.ts`

## Interface — exact replacements

Plain reader-facing words only: no "plate", "engraving", "ink", "wash", "roundel", "station", "ruler", "mark", "burnish", "observation", or roman numerals.

**`interaction`** (replaces `"Launch a 24-comet flock and tune inertia w and social pull c₂ as particles orbit personal and global bests."`):

```ts
    interaction:
      "Guide twenty-four birds across dusk fields of grain. Each bird plants a personal flag at its own richest find while the steeple lantern lights the whole flock's best find. Slide the momentum lever, wind the call horn, advance sixty flights, and watch the sweep ledger settle.",
```

**Step 1** (`title` stays `"Flock convergence"`):

```ts
      {
        title: "Flock convergence",
        prompt: "Fly sixty flights and follow the lantern and the tails.",
        observe:
          "With momentum at 0.72 and the call horn at 1.4, the birds sweep wide across the hedged fields at first. As the flock's best deepens, the horn funnels the sweep into the deepest hollow, the tails shorten, and every bird's flag gathers around the steeple lantern.",
      },
```

**Step 2** (`title` stays `"Premature collapse"`):

```ts
      {
        title: "Premature collapse",
        prompt: "Drop the momentum lever to 0.2, wind the call horn to 2.8, and fly again.",
        observe:
          "With little momentum and a loud horn, each flight snaps toward whichever hollow the first sweep lit. The flags cluster on that shallow field, the sweep ledger flattens early, and the deepest hollow stays unfound.",
      },
```

## Tests (copy exactly)

`src/content/curriculum/particle-swarm-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("particle-swarm")!;
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("particle-swarm lesson text", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(/comet|beacon|slider|webgl|canvas|plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });

  it("names the flock, fields, flags, lantern, lever, horn and ledger", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["bird", "field", "flag", "lantern", "lever", "horn", "ledger"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the step titles and prompts", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual(["Flock convergence", "Premature collapse"]);
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Fly sixty flights and follow the lantern and the tails.",
      "Drop the momentum lever to 0.2, wind the call horn to 2.8, and fly again.",
    ]);
  });

  it("leaves the question and maths untouched", () => {
    expect(lesson.question).toBe("How does a flock find the lowest valley?");
    expect(lesson.maths).toHaveLength(1);
  });
});
```

## Steps

1. Create `src/content/curriculum/particle-swarm-lesson.test.ts`.
2. Update only `interaction`, `steps[0].prompt`, `steps[0].observe`, `steps[1].prompt`, and `steps[1].observe` for `particle-swarm` in `src/content/curriculum/lessons/optimisation.ts`.
3. Run CHECK.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell particle-swarm in flock, flags and steeple-lantern words
