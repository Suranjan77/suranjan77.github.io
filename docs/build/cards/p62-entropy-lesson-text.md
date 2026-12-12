# Card P62: the entropy lesson text — granary, sacks, slates

Owner: qwen. Depends on: P61.

## Goal

Rewrite the entropy-cross-entropy-kl lesson's reader-facing strings so they describe
the plate the queue is building — five crop sacks on a granary floor, a plank gallery
above them, slates that read what a wrong guess costs, a brass transfer wheel — instead
of the old picture of bars, words and one-hot vectors. The scope is five things in
`src/content/curriculum/lessons/probability.ts`: the `interaction` string (line 268 —
it still says "Drag the bars") and each step's `prompt` and `observe` (lines 282–303 —
the prompts still say "the model's bars", "Copy p into q" and "one-hot on “mat”"; the
observes still say "five words", "a single observed word" and "q(mat)"). The step `title`s are the
design's and stay. The `summary` (lines 266–267) and both `assumptions`
(lines 304–307) are pure maths with no old-picture vocabulary — "distribution",
"log base 2", "probability floor" — and stay untouched, as do `maths`, `question`,
`inAI`, `tags` and `references`. The lesson has no `codex` and its steps carry no
`claim`; nothing is added.

## Read

- `docs/lessons/probability.md` lines 337–363 (the four steps — every challenge line
  below is quoted from here — plus Honesty: bits not nats, floor 0.001).
- `docs/lessons/probability.md` lines 324–335 (Control: what the reader can actually
  do — drag a sack's grain, the row flows, the wheel pours).
- `src/content/curriculum/lessons/probability.ts` lines 260–313 (the lesson as it
  stands: `summary` 266–267, `interaction` 268, `steps` 282–303, `assumptions`
  304–307).

## Files

- Modify: `src/content/curriculum/lessons/probability.ts`
- Create: `src/content/curriculum/entropy-lesson.test.ts`

## Interface

Every replacement string, verbatim. Plain words only — no plate, engraving, ink,
station, ruler, mark, observation; and no vocabulary from the old picture: no "bars",
no "words", no "one-hot", no "mat", no "model" for q. The four prompts are the
design's challenge lines, word for word.

**`interaction`** (replaces lines 268):

```ts
    interaction:
      "Step through four steps. Five sacks of wheat, barley, oats, rye and beans stand on the granary floor: how much grain fills each sack is the truth p. Above them, a plank gallery carries the same five sacks for q — what you believe before you look. Drag a sack's grain up or down and the other four flow, so each row always sums to one. A slate leaning on each belief sack reads what that crop's guess costs, in bits. The three chalk slats on the right wall read the unavoidable surprise, the price paid, and the gap between them. Turn the brass wheel to pour the truth row into the belief row.",
```

**The four `prompt`s** (the design's challenges, lines 340–341, 344–345, 348–349, 354–355):

1. `"Drag the belief sacks and read what a wrong guess costs."`
2. `"Drag the truth toward level, then toward one crop."`
3. `"Pour the truth into the belief with the wheel, then nudge one belief sack away."`
4. `"With the truth certain, read what you pay."`

**The `observe`s** (step 3's observe is pure maths — "Cross-entropy is entropy plus
the KL gap, and the gap is zero only when q = p. Swap roles and KL changes: it is not
a distance." — and stays; the other three carry "word" or the old picture and are
replaced):

1. `"Each belief sack carries a slate reading what the guess costs for that crop, in bits: a guess of ½ costs 1 bit, ¼ costs 2, 1/1024 costs 10. Confident wrong guesses are expensive."`
2. `"Level the five truth sacks and the unavoidable slat reads log₂ 5 ≈ 2.32 bits — the surprise you cannot design away. Fill one sack to the brim and it reads zero: a certain outcome has no surprise left."`
3. *(unchanged.)*
4. `"With the wheat sack full to the brim, everything you pay is the one slate under it: −log₂ q(wheat). That number is the loss a language model minimises for every token, and the paid slat writes it as 2 to that power — the perplexity."`

## Tests (write in full, exact)

Create `src/content/curriculum/entropy-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("entropy-cross-entropy-kl")!;

/* Only the strings P62 rewrites: interaction, the four prompts and the
   observes of steps 1, 2 and 4. Titles, step 3's observe, summary,
   assumptions, maths and references keep their words on purpose and
   are not tested here. */
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("entropy lesson — P62: describes the sacks and slates the plate draws", () => {
  it("has no vocabulary from the old bars-and-words picture", () => {
    expect(everyString).not.toMatch(/\bbars\b|\bword|\bone-hot|\bmat\b|\bmodel'\b|slider/i);
    expect(everyString).not.toMatch(/plate|engrav|ink|wash|burnish|station|ruler/i);
  });

  it("names the granary picture the plate draws", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["sack", "grain", "slate", "wheat"]) expect(lower).toContain(word);
  });

  it("counts the design's numbers", () => {
    for (const n of ["1 bit", "2", "10", "log₂ 5 ≈ 2.32", "−log₂ q(wheat)"]) {
      expect(everyString).toContain(n);
    }
  });

  it("pins the four challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Drag the belief sacks and read what a wrong guess costs.",
      "Drag the truth toward level, then toward one crop.",
      "Pour the truth into the belief with the wheel, then nudge one belief sack away.",
      "With the truth certain, read what you pay.",
    ]);
  });

  it("keeps step 3's maths-only observe and every title", () => {
    expect(lesson.steps![2].observe).toBe(
      "Cross-entropy is entropy plus the KL gap, and the gap is zero only when q = p. Swap roles and KL changes: it is not a distance.",
    );
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Surprise is measured in bits",
      "Entropy is the unavoidable part",
      "KL is the price of being wrong",
      "This is the training loss",
    ]);
  });

  it("leaves summary, assumptions and the maths alone", () => {
    expect(lesson.summary).toBe(
      "Entropy measures the surprise of a distribution; cross-entropy measures the surprise when you code with the wrong one; the gap between them is the KL divergence.",
    );
    expect(lesson.assumptions![0]).toContain("log base 2");
    expect(lesson.assumptions![1]).toContain("0.001");
    expect(lesson.maths).toHaveLength(3);
  });

  it("keeps every step's challenge and observation substantial", () => {
    expect(lesson.steps).toHaveLength(4);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});
```

## Steps

1. Create the test file above. Run
   `npx vitest run src/content/curriculum/entropy-lesson.test.ts` — red: the old
   strings say "bars", "word", "mat" and "Copy p into q".
2. Rewrite `interaction`, the four `prompt`s and the observes of steps 1, 2 and 4 in
   `probability.ts` to the strings in Interface, verbatim. Touch nothing else in the
   entropy lesson object — not its `summary`, not its `assumptions`, not any other
   lesson.
3. Same vitest command — green. Then `npx tsc --noEmit -p .`.
4. Run the CHECK below, then write the report.

CHECK: npx vitest run src/content/curriculum/entropy-lesson.test.ts && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): retell the entropy lesson in sacks and slates words