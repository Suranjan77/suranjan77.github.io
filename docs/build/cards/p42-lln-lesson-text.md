# Card P42: lln-and-clt lesson text — the weighbridge and the chalk wall

Owner: qwen. Depends on: P41.

## Goal

Rewrite the picture-describing fields of the `lln-and-clt` entry in `src/content/curriculum/lessons/probability.ts` so they describe the mill's weighbridge, scoop wheel, crank, plaster chalk wall and grain shelf instead of the old slider, grain pile, Fig. 1 and Fig. 3. Keep the step titles, claims, summary, question, maths, codex[1..2], assumptions[1] and references untouched (mathematical claims stay intact), and add `src/content/curriculum/lln-lesson.test.ts` to pin the new vocabulary and reject forbidden words.

## Read

- `docs/lessons/probability.md` lines 208–288 — the design: Subject, Composition, Control, Steps (six challenges), Honesty.
- `src/content/curriculum/lessons/probability.ts` — locate the entry with `slug: "lln-and-clt"` by slug (not line number, as earlier cards edit other lessons in this file).
- `docs/build/cards/p82-mle-lesson-text.md` — the word-pinning test pattern.

## Files

- Modify: `src/content/curriculum/lessons/probability.ts` (the `lln-and-clt` entry only)
- Create: `src/content/curriculum/lln-lesson.test.ts`

## Interface — exact replacements

Plain reader-facing words only — never "plate", "engraving", "ink", "wash", "roundel", "station", "ruler", "mark", "burnish", "observation", "Fig.", "slider", or roman numerals.

**`interaction`** — replace with:

```ts
    interaction:
      "Turn the crank beside the weighbridge through four notches — 1, 2, 5, then 30 scoops per sack. Each sack is weighed on the plank bridge and chalked onto the plaster wall as a tally stroke, 1,500 sacks per setting. On the sixth step, pick among the four grain scoops on the shelf (or press [ and ]) — exponential, two kinds mixed, level or a spike — and watch every grain chalk a bell at 30 scoops.",
```

**`steps`** — keep every `title` and `claim` verbatim; replace `prompt` and `observe` for each of the six steps:

1. *The parent*:
```ts
        prompt: "Look how lopsided the parent is.",
        observe:
          "Above the weighbridge, the grain bin shows the parent density: an exponential, tall at the left edge and trailing away to the right. Its mean μ is about 0.19 and its spread σ about 0.18. The plaster wall at the right is still blank.",
```
2. *n = 1*:
```ts
        prompt: "Compare the tally with the parent.",
        observe:
          "With the crank at 1 scoop per sack, each sack's weight is a single draw from the bin. All 1,500 sacks chalk their weights onto the wall in 48 columns, and the tally wears the parent's own shape: a cliff at the left, a tail to the right.",
```
3. *n = 2*:
```ts
        prompt: "Find the corner that disappeared.",
        observe:
          "Turn the crank to 2 scoops per sack. Landing near zero now needs both scoops to be small, so the tally no longer stands tallest at the left edge: the sharp cliff becomes a rounded rise, and the peak moves inward.",
```
4. *n = 5*:
```ts
        prompt: "Check the tally against the bell.",
        observe:
          "At 5 scoops per sack the tally is nearly symmetric, and the normal curve N(μ, σ²/5) is drawn in red chalk over the shaded columns. The tally follows the curve closely, with only a slight lean to the right.",
```
5. *n = 30*:
```ts
        prompt: "Read how much narrower the tally is.",
        observe:
          "At 30 scoops per sack the chalk tally is a narrow bell centred on μ. Beneath the wall, σ/√30 ≈ 0.033 is written alongside a spread bar comparing the parent's width with the tally's: about five and a half times (√30) narrower.",
```
6. *Any parent*:
```ts
        prompt: "Find a grain that does not make a bell.",
        observe:
          "The shelf of four grain scoops is now live: exponential, two kinds mixed, level, or a single spike. At 30 scoops per sack, every grain chalks a bell centred on its own mean — two kinds included; the spike's bell is only very narrow because its parent has very little spread.",
```

**`codex[0]`** — replace only the first element (leave `codex[1]` and `codex[2]` untouched):

```ts
      "The mill's weighbridge and chalk wall. Above, the grain bin shows the starting distribution under its density curve, feeding a scoop wheel. A plank bridge on a stone fulcrum weighs each sack of n scoops and sends its weight up a chute to a plaster wall of 48 columns, where 1,500 sacks are chalked as tally strokes. A geared crank sets n to 1, 2, 5 or 30 scoops. From n = 5, the normal curve N(μ, σ²/n) is drawn in red chalk over the tally, and at n = 30 a comparison bar sets the parent's spread against σ/√30.",
```

**`assumptions[0]` and `assumptions[2]`** — update only the old "grain"/"pile" picture nouns to "sack"/"tally" (leave `assumptions[1]` untouched):

```ts
      "Nothing is approximated. Each sack weight is the mean of n seeded draws, and the red chalk curve is N(μ, σ²/n) computed from the distribution, not fitted to the tally.",
```
and:
```ts
      "The chalk wall holds 1,500 sacks; small wiggles in the tally are sampling noise, not failures of the theorem.",
```

## Tests (copy exactly)

Create `src/content/curriculum/lln-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("lln-and-clt")!;

const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  lesson.codex![0],
  lesson.assumptions![0],
  lesson.assumptions![2],
];
const everyString = JSON.stringify(rewritten);

describe("lln-and-clt lesson — P42: describes the weighbridge and chalk wall", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(
      /\b(plate|engraving|ink|wash|roundel|station|ruler|mark|burnish|observation|slider|pile|buttons?)\b|fig\./i,
    );
  });

  it("names the weighbridge, crank, scoops, sack, tally and chalk wall", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["weighbridge", "crank", "scoop", "sack", "tally", "chalk", "shelf"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the six challenges from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Look how lopsided the parent is.",
      "Compare the tally with the parent.",
      "Find the corner that disappeared.",
      "Check the tally against the bell.",
      "Read how much narrower the tally is.",
      "Find a grain that does not make a bell.",
    ]);
  });

  it("leaves the step titles, question and summary untouched", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The parent",
      "n = 1",
      "n = 2",
      "n = 5",
      "n = 30",
      "Any parent",
    ]);
    expect(lesson.question).toBe("Why do averages behave so well, whatever you average?");
    expect(lesson.summary).toContain("central limit theorem");
  });

  it("keeps every step substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(20);
    }
  });
});
```

## Steps

1. Create `src/content/curriculum/lln-lesson.test.ts` and run `npx vitest run src/content/curriculum/lln-lesson.test.ts` — red on the old strings.
2. Apply the exact string replacements to the `lln-and-clt` entry in `src/content/curriculum/lessons/probability.ts`, touching no other lesson. Re-run — green.
3. Run the CHECK below.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell lln-and-clt as the weighbridge and the chalk wall
