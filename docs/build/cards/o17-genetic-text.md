# Card O17: genetic-algorithm lesson text — night chart, pedigree loom and diversity glass

Owner: qwen. Depends on: O16.

## Goal

Update the `genetic-algorithm` entry in `src/content/curriculum/lessons/optimisation.ts` so
its `interaction` and both steps' `prompt` and `observe` describe the fancier's breeding
chart: thirty-two birds hung as stars over a range of hollows, the four best lines ringed,
the pedigree loom weaving two parents' coordinates, the brass scatter wheel (σ from 0.02 to
0.85), the season crank, the diversity glass with its settling sand-line, and the struck
ledger in the margin. Keep `title`, `question`, `summary`, `maths`, `assumptions`,
`references`, `tags`, `inAI`, `minutes`, `prerequisites`, `status`, `phase`, and both step
`title`s untouched.

## Read

- `src/content/curriculum/lessons/optimisation.ts` lines 34–59 — the `genetic-algorithm`
  lesson object (locate by `slug: "genetic-algorithm"`, since O3 edits lines above it).
- `docs/lessons/optimisation.md` lines 113–198 — Subject, Composition, Control, Steps.
- `docs/build/cards/o15-genetic-model.md` — pinned diversity values (`0.036` at σ = 0.02,
  `0.350` at σ = 0.25, `1.026` at σ = 0.85 after 8 seasons).

## Files

- Modify: `src/content/curriculum/lessons/optimisation.ts` (only the `genetic-algorithm`
  entry's `interaction`, and steps 0–1 `prompt` and `observe`)
- Create: `src/content/curriculum/genetic-lesson.test.ts`

## Interface

Plain reader-facing words only — no forbidden vocabulary (`plate`, `engraving`, `ink`,
`wash`, `roundel`, `station`, `ruler`, `mark`, `burnish`, `observation`, roman numerals).

Exact replacements in `src/content/curriculum/lessons/optimisation.ts` for slug
`"genetic-algorithm"`:

- `interaction`:
```ts
    interaction:
      "Crank seasons on a breeding chart of thirty-two stars, weaving the four best lines on the pedigree loom and turning the scatter wheel while watching the diversity glass settle.",
```

- Step 1 (`title` stays `"Selection pulls toward deep basins"`):
```ts
      {
        title: "Selection pulls toward deep basins",
        prompt: "Crank twelve seasons and follow the ringed four.",
        observe:
          "Each season only the top lines breed on the pedigree loom — one parent's easting woven with the other's northing — pulling the brightest stars into the deepest hollow while struck poor lines gather as ghosts in the margin.",
      },
```

- Step 2 (`title` stays `"Too little vs too much mutation"`):
```ts
      {
        title: "Too little vs too much mutation",
        prompt: "Turn σ to 0.02 and run eight seasons; then turn σ to 0.85 and run eight.",
        observe:
          "At 0.02 hatchlings hang within a hair of their parents and the diversity glass runs nearly empty; at 0.85 the shake overwhelms the weave and scatters the flock across the whole chart, while 0.25 holds between the two.",
      },
```

## Tests (copy exactly)

Create `src/content/curriculum/genetic-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("genetic-algorithm")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("genetic-algorithm lesson text", () => {
  it("uses plain reader-facing words with no forbidden vocabulary", () => {
    expect(everyString).not.toMatch(
      /plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation|webgl|slider|constellation/i,
    );
  });

  it("names the chart, loom, scatter wheel, crank, diversity glass and margin ghosts", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["loom", "scatter", "crank", "diversity glass", "hollow", "ghost"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the two challenges and preserves both step titles", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Selection pulls toward deep basins",
      "Too little vs too much mutation",
    ]);
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Crank twelve seasons and follow the ringed four.",
      "Turn σ to 0.02 and run eight seasons; then turn σ to 0.85 and run eight.",
    ]);
  });

  it("preserves the opening question and mathematical assumption", () => {
    expect(lesson.question).toBe("Can selection and mutation find good solutions?");
    expect(lesson.assumptions).toEqual([
      "Top 25% elitist selection with coordinate crossover and isotropic Gaussian mutation.",
    ]);
  });
});
```

## Steps

1. Create `src/content/curriculum/genetic-lesson.test.ts`. Run vitest — red on the old copy.
2. Update only the `genetic-algorithm` entry's `interaction`, `steps[0].prompt`,
   `steps[0].observe`, `steps[1].prompt`, and `steps[1].observe` in
   `src/content/curriculum/lessons/optimisation.ts`.
3. Run CHECK below.

CHECK: npx vitest run src/content/curriculum/genetic-lesson.test.ts && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell genetic-algorithm lesson in pedigree-loom words
