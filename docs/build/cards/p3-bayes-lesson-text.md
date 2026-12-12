# Card P3: the bayes lesson text — town, sieve, cart, board

Owner: qwen. Depends on: P2.

## Goal

Rewrite the bayes-rule lesson's reader-facing strings so they describe the plate the
queue is building — a town plan of a thousand households, a prevalence wheel, a shaking
sieve, an iron cart, a tally board — instead of the old grid of squares with shaded
cells and prior/posterior bars. The scope is seven things in
`src/content/curriculum/lessons/probability.ts`: the `summary` (line 102 — it still
describes the deprecated coin-flipping picture and carries the banned word
"observation"), the `interaction` string (lines 103–104), each step's `prompt`,
`observe` and `claim` (lines 118–161 — the claims still say "squares" and "shaded",
which contradict the new picture), `assumptions[0]` (line 168 — it says "squares"),
and codex item 1 (the first entry of lines 162–166). Step `title`s,
`assumptions[1..2]`, codex items 2–3, `maths`, `question` and `references` are
untouched. The claims keep their mathematical content; only the picture vocabulary
changes, and each percentage the tally board now engraves as a plain fraction becomes
one in the claim too.

## Read

- `docs/lessons/probability.md` lines 57–104 (the caption and running head, the
  control rules, and the six steps — every challenge line below is quoted from here).
- `src/content/curriculum/lessons/probability.ts` lines 95–177 (the lesson as it
  stands: `summary` 101–102, `interaction` 103–104, `steps` 118–161 with `claim`s at
  124, 131, 138, 145, 152, 159, `codex` 162–166, `assumptions` 167–171).
- `src/content/curriculum/matrices-lesson.test.ts` lines 1–38 (the word-pinning test
  pattern this card copies).

## Files

- Modify: `src/content/curriculum/lessons/probability.ts`
- Create: `src/content/curriculum/probability-lesson.test.ts`

## Interface

Every replacement string, verbatim. Plain words only — no plate, engraving, ink,
station, ruler, mark, observation; no roman numerals; rates as plain fractions.

**`summary`** (replaces line 102):

```ts
    summary:
      "Bayes' rule turns a prior and a likelihood into a posterior. Counting households on a town plan makes base rates visible; shaking the sieve over the town and reading the cart turns the rule into a count.",
```

**`interaction`** (replaces lines 103–104):

```ts
    interaction:
      "Step through six steps. A town plan lays out a thousand household lots; ten are ill at 1 in 100, each a cross-hatched shuttered door. Turn the prevalence wheel to re-lay the town at a new rate, and hold the sieve to shake it: everything that passes the mesh falls into the iron cart, the positives. The tally board by the cart counts what is inside. In the last step the cart's 59 households are re-laid on a small plan and tested again. Stop at the fifth step with the wheel at 1 in 5 or more.",
```

**The six `prompt`s** (step 1 already matches the design and stays):

1. `"Count the ill: how rare is it?"` — unchanged.
2. `"Shake the sieve and find the ill house the mesh let stay."`
3. `"Keep shaking. Compare the healthy figures in the cart with the ill ones."`
4. `"Read the chance that a household in the cart is ill."`
5. `"Turn the wheel up until the sickness is common, and watch what happens to the cart."`
6. `"Shake the small sieve. How many who test positive twice are ill?"`

**The six `observe`s**:

1. `"A town plan lays out a thousand household lots, forty by twenty-five. Ten of them are ill: each ill lot is cross-hatched like a shuttered door, and the other 990 carry a single shallow hatch stroke. The wheel stands at the bottom of its travel, reading 1 in 100."`
2. `"Hold the sieve and shake. The mesh lets nine of the ten ill households tumble through into the iron cart; one ill lot keeps its place on the plan, the one the test missed. The cart holds nine figures, all cross-hatched."`
3. `"The mesh is not fine enough to stop every healthy householder: 5% of the 990 well tumble through too. Keep shaking and about fifty healthy figures join the nine ill in the cart. The tally board climbs to ill 9 · well 50 · in the cart 59."`
4. `"The sift is done. The ill figures are drawn to the cart's floor, the healthy stack above them, and the tally board reads 9 of 59 — about 1 in 7. Counted, not computed: you can see the cart is mostly healthy."`
5. `"Turn the wheel past 1 in 5 and the town is re-laid: 200 ill lots among the 1000. The cart empties and refills as the shake runs again, and now 180 of 220 in the cart are ill. The board reads about 4 in 5."`
6. `"Back at 1 in 100, the 59 households from the cart are re-laid on the small plan and shaken a second time, errors independent of the first test. Eight of the nine ill test positive again; three of the fifty well do. The board reads 8 of 11 — the first answer became the second question."`

**The six `claim`s** (each keeps the old claim's numbers and meaning; only the
picture words change, and each percentage the board engraves as a fraction becomes
one here too):

1. `"Ten of the thousand household lots are cross-hatched: before any test, the chance that a household is ill is 1 in 100."`
2. `"Nine of the ten ill households tumble through the mesh and one keeps its place on the plan: a sensitivity of 90% finds nine ill households in ten and misses the tenth."`
3. `"Fifty healthy households tumble through the mesh against nine ill ones: when the illness is rare, false alarms outnumber true positives more than five to one."`
4. `"Of the 59 households in the cart, 9 are ill: the chance that a positive household is ill is 9 of 59, about 1 in 7, counted rather than computed."`
5. `"With the same sieve, a prevalence of 20% makes 180 of the 220 households in the cart ill, about 4 in 5: the evidence did not change, the prior did, and the posterior followed it."`
6. `"After two positive tests, 8 of the 11 households left in the cart are ill: the first posterior became the second test's prior."`

**Codex item 1** (the first entry of the `codex` array; items 2 and 3 stay):

```ts
      "A thousand households laid as a town plan, forty lots by twenty-five. The ill lots are cross-hatched like shuttered doors; the well carry a single shallow hatch. The sieve is the test: its mesh lets nine ill households in ten through, and about one healthy householder in twenty through too. Everything that passes falls into the iron cart — the positives — and the tally board by the cart counts them. The small plan at the lower left re-lays the cart's households for the second test.",
```

**`assumptions[0]`** (items 2 and 3 stay):

```ts
      "The households are expected counts, rounded to whole households so the groups still add up. The rounding moves the posteriors by a few percent at most.",
```

## Tests (copy exactly)

Create `src/content/curriculum/probability-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("bayes-rule")!;

/* Only the strings P3 rewrites: summary, interaction, each step's prompt,
   observe and claim, codex item 1 and assumptions[0]. Titles, codex items
   2–3, assumptions[1..2], maths and references keep their old words on
   purpose and are not tested here. */
const rewritten = [
  lesson.summary,
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe, s.claim]),
  lesson.codex![0],
  lesson.assumptions![0],
];
const everyString = JSON.stringify(rewritten);

describe("bayes lesson — P3: describes the sieve and the cart the plate draws", () => {
  it("has no vocabulary from the old grid-of-squares picture", () => {
    expect(everyString).not.toMatch(/square|shad|grid|slider|circle|fig\.|plate|station|ruler|mark|ink|wash|burnish|observation|engrav/i);
  });

  it("names the town, the sieve, the cart and the households", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["town", "sieve", "cart", "household"]) expect(lower).toContain(word);
  });

  it("counts the design's numbers, in plain fractions", () => {
    for (const n of ["1 in 100", "9 of 59", "about 1 in 7", "180 of 220", "about 4 in 5", "8 of 11", "200 ill lots"]) {
      expect(everyString).toContain(n);
    }
  });

  it("pins the six challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Count the ill: how rare is it?",
      "Shake the sieve and find the ill house the mesh let stay.",
      "Keep shaking. Compare the healthy figures in the cart with the ill ones.",
      "Read the chance that a household in the cart is ill.",
      "Turn the wheel up until the sickness is common, and watch what happens to the cart.",
      "Shake the small sieve. How many who test positive twice are ill?",
    ]);
  });

  it("pins the six claims the new picture carries", () => {
    expect(lesson.steps!.map((s) => s.claim)).toEqual([
      "Ten of the thousand household lots are cross-hatched: before any test, the chance that a household is ill is 1 in 100.",
      "Nine of the ten ill households tumble through the mesh and one keeps its place on the plan: a sensitivity of 90% finds nine ill households in ten and misses the tenth.",
      "Fifty healthy households tumble through the mesh against nine ill ones: when the illness is rare, false alarms outnumber true positives more than five to one.",
      "Of the 59 households in the cart, 9 are ill: the chance that a positive household is ill is 9 of 59, about 1 in 7, counted rather than computed.",
      "With the same sieve, a prevalence of 20% makes 180 of the 220 households in the cart ill, about 4 in 5: the evidence did not change, the prior did, and the posterior followed it.",
      "After two positive tests, 8 of the 11 households left in the cart are ill: the first posterior became the second test's prior.",
    ]);
  });

  it("stops the reader at the fifth step with the sickness common", () => {
    expect(lesson.interaction).toContain("1 in 5");
    expect(lesson.steps![4].observe).toContain("200 ill lots");
  });

  it("leaves titles and the opening question alone", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The population",
      "The test finds the ill",
      "False alarms",
      "The posterior",
      "A commoner illness",
      "Test again",
    ]);
    expect(lesson.question).toBe("How should a piece of evidence change what you believe?");
  });

  it("keeps every step's challenge and observation substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});
```

## Steps

1. Create the test file above. Run
   `npx vitest run src/content/curriculum/probability-lesson.test.ts` — red: the old
   strings carry "square", "shaded", "slider", "Fig." and the old challenges and
   claims.
2. Rewrite `summary`, `interaction`, the six `prompt`s, the six `observes`, the six
   `claim`s, `assumptions[0]` and codex item 1 in `probability.ts` to the strings in
   Interface, verbatim. Touch nothing else in the file.
3. Same vitest command — green. Then `npx tsc --noEmit -p .`.
4. Run the check below, then write the report.

CHECK: npx vitest run src/content/curriculum/probability-lesson.test.ts && npx tsc --noEmit -p . && npx eslint src/content/curriculum

COMMIT: feat(lessons): retell the bayes lesson in town, sieve and cart words