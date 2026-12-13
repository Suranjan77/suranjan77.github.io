# Card P82: the maximum-likelihood lesson text — heaps, sieves and the balance

Owner: qwen. Depends on: P81.

## Goal

Rewrite the maximum-likelihood entry's reader-facing strings so they describe the plate the
queue is building — a timber rack with one hanging sieve, heaps of grain on the floor axis,
stems rising to the sieve's belly, a balance weighing their product in nats, a ploughed loss
field, a bellows and a data lever. Today's copy still says "Drag μ along the axis" and "the
NLL surface", and two of its claims are not true of the new plate: step 3's "More data makes
the valley narrower" is false for the mean-NLL field the map ploughs (the rise at a fixed
offset is δ²/2σ̂² — n cancels; printer), and step 2's implied "every stem thins" under a
coarse mesh is 15 of 18 (three tail heaps fatten — P81's honesty note). The rewrite fixes
both while keeping the mathematics. `summary`, `question`, `maths`, `assumptions`,
`references`, `tags`, `inAI`, `minutes`, `prerequisites`, `status` and `phase` stay exactly
as they are: they already match the design's Honesty block. One content file, one new test,
no code.

## Read

- `src/content/curriculum/lessons/probability.ts` — the entry with `slug: "maximum-likelihood"`
  (as of writing it spans lines 314–367; the bayes slice's lesson-text card P3 edits the
  same file *before* this one runs, so locate every field by its content and slug, never by
  line number). Fields that change: `interaction`, step 1's `title`, and each step's
  `prompt` and `observe`. The old strings are quoted below verbatim.
- `docs/lessons/probability.md` lines 373–460 — the design: subject 375–380, the four steps
  and their challenge lines 427–444 (every prompt below is quoted from here), Honesty
  446–451.
- `docs/build/cards/p81-mle-checks.md` — the gates the copy must not contradict: the stub
  at STUB_RATIO with a 3.1–5.2-nat scale drop (step 1), nearly-every-stem honesty (step 2),
  the work clause and the carved star (step 3), the pulled carve 0.69 → 0.92 with the mesh
  stepping to detent 1.0 (step 4).
- `docs/build/cards/p3-bayes-lesson-text.md` — the word-pinning test pattern this card copies.

## Files

- Modify: `src/content/curriculum/lessons/probability.ts` (the maximum-likelihood entry only
  — every other entry in the file is untouched)
- Create: `src/content/curriculum/mle-lesson.test.ts`

## Interface — the replacements, verbatim

Plain words only — no plate, engraving, ink, station, ruler, observation; no μ or σ symbols
in reader-facing strings (the carriage *is* μ, the mesh *is* σ on the plate).

**`interaction`** — old: `"Drag μ and σ against the data and watch per-point log-likelihoods and the NLL surface."`

```ts
    interaction:
      "Step through four steps. The carriage slides along the rack's rail to set where the sieve hangs; the wheel chooses among five meshes of coarsening wire. Every heap on the floor sends one stem up to the sieve, and the balance at the rack's foot weighs their product in nats. Drag the star on the ploughed loss field to set both at once, or pump the bellows to roll the estimate downhill one gradient step at a time. The lever adds the stray sack — the outlier — to the day's heaps.",
```

**Step 1** — title old: `"Each point votes"`. New: `"Each heap votes"` (the design's title;
the plate counts heaps, not points).

Prompt old: `"Drag μ along the axis."`

```ts
        prompt: "Slide the carriage and watch the stems.",
```

Observe old: `"Each stem is the model's density at a data point. The likelihood multiplies them all, so a single point in the tails, with a short stem, drags the product down."`

```ts
        observe: "Every heap sends one stem up to the hanging sieve — its length is that heap's chance under the mesh. Slide the carriage and the stems rise and fall together; the balance weighs their product as a sum of logs, in nats. A heap caught in the sieve's tail gets a stub of a stem, and the whole scale tips down: one bad heap can sink the day.",
```

**Step 2** — title stays *Spread is a trade-off*.

Prompt old: `"Drag σ in and out."`

```ts
        prompt: "Change the mesh in and out.",
```

Observe old: `"Too narrow and outer points become very unlikely; too wide and every point gets a thin share. The best σ balances the two, and it is the data's own standard deviation."`

```ts
        observe: "A mesh too coarse spreads the sieve thin: nearly every stem shrinks, while only the far tails fatten to cover their distance. A mesh too fine starves the outskirts — the outermost heaps' stems shrink to a hair. The mesh that keeps every stem alive is the data's own spread.",
```

The honesty correction lives here: printer says σ = 2 thins 15 of the 18 stems, not all —
the three tail heaps (−0.24, 2.25, −0.12) fatten beyond d ≈ 1.195 from the centre, and that
fattening is exactly the covering step 4 exploits. "Nearly every stem shrinks, while only the
far tails fatten" says both halves truthfully.

**Step 3** — title stays *A landscape of parameters*.

Prompt old: `"Drag the point on the map, or press Step downhill."`

```ts
        prompt: "Drag the star, or pump the bellows downhill.",
```

Observe old: `"Every (μ, σ) has a loss. Gradient steps roll down to the star, the maximum-likelihood estimate. More data makes the valley narrower."`

```ts
        observe: "The ploughed field at the lower right is the loss: every setting of carriage and mesh has a cost, furrowed every half nat. Drag the star or pump the bellows and the estimate rolls downhill to the carved star — where the arithmetic puts it. The balance weighs the sum of every stem's log, so on a heavier day each wrong setting costs more nats.",
```

The false claim is replaced, not softened: the map ploughs the **mean** NLL, whose rise at a
fixed offset is δ²/2σ̂² whatever n is (printer: 0.0654 at 18 heaps vs 0.0720 at 28 — the
valley does not narrow). What *is* true, and what the sentence now says: the balance weighs
log-sums, so on a heavier day the same wrong setting costs more nats there. The furrow
spacing stays the design's half-nat; P88 pins the drawn window that keeps it readable.

**Step 4** — title stays *Outliers pull*.

Prompt old: `"Add the outlier at 4.6."`

```ts
        prompt: "Weigh the day's heaps and the stray sack.",
```

Observe old: `"The mean shifts and σ widens to cover it. Maximum likelihood trusts the model completely, so one bad point can move it a long way."`

```ts
        observe: "Call in the stray sack at 4.6 and every stem is re-weighed across twenty-nine heaps. The centre slides toward the sack and the hung mesh steps coarser to cover it: the spread jumps from 0.69 to 0.92, a third wider, and the carved star moves to meet them. Maximum likelihood trusts every heap it is given — one bad heap drags the whole estimate toward itself.",
```

The numbers are P81's printer pins: clean carve σ̂ = 0.691, sack-data carve σ̂ = 0.922 (a
third wider), nearest mesh detent 1.0 — so "steps coarser" is what the rack visibly does.
The magnitude claim is stated only where it holds (the spread); the centre slides *toward*
the sack, which is direction, not distance.

## Tests (write in full, exact)

Create `src/content/curriculum/mle-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("maximum-likelihood")!;

/* Only the strings P82 rewrites: interaction and each step's title, prompt
   and observe. Summary, question, maths, assumptions, references, tags and
   inAI keep their words on purpose and are not tested here. */
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("maximum-likelihood lesson — P82: describes the sieve rack the plate draws", () => {
  it("has no vocabulary from the old scatter-and-curve picture", () => {
    expect(everyString).not.toMatch(/square|shad|grid|slider|circle|fig\.|plate|station|ruler|ink|wash|burnish|observation|engrav|webgl|canvas|curve/i);
  });

  it("names the rack, the sieve, the stems and the scale", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["heap", "sieve", "carriage", "mesh", "stem", "balance", "bellows", "sack"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the four challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Slide the carriage and watch the stems.",
      "Change the mesh in and out.",
      "Drag the star, or pump the bellows downhill.",
      "Weigh the day's heaps and the stray sack.",
    ]);
  });

  it("pins the step titles — heaps vote, not points", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Each heap votes",
      "Spread is a trade-off",
      "A landscape of parameters",
      "Outliers pull",
    ]);
  });

  it("states the coarse-mesh failure honestly — nearly every stem, not every stem", () => {
    expect(lesson.steps![1].observe).toContain("nearly every stem");
    expect(lesson.steps![1].observe).not.toContain("every stem is thin");
  });

  it("gives the outlier's pull in the fixture's own numbers", () => {
    expect(lesson.steps![3].observe).toContain("4.6");
    expect(lesson.steps![3].observe).toContain("0.69");
    expect(lesson.steps![3].observe).toContain("0.92");
  });

  it("leaves the opening question alone", () => {
    expect(lesson.question).toBe("Which parameters make the data least surprising?");
  });

  it("keeps every step substantial", () => {
    expect(lesson.steps).toHaveLength(4);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});
```

The forbidden-word regex admits every string above (no "ink", no "curve", no "plate") and
rejects the old ones on three counts at once: the prompts differ from the design's
challenges, the vocabulary words are absent, and the title still says "points".

## Behaviour checklist

- No behaviour: copy only. No scene, model or test file changes; no imports change. The stub
  Scene reads `lesson.steps` for its caption, so the new prompts flow through untouched.
- After the edit, `git diff src/content/curriculum/lessons/probability.ts` shows only the
  maximum-likelihood entry's `interaction`, one `title`, four `prompt`s and four `observe`s
  moved — no reflow of untouched lines, no formatting pass anywhere in the file.

## Steps

1. Create the test file above. Run
   `npx vitest run src/content/curriculum/mle-lesson.test.ts` — red on the old strings.
2. Apply the replacements above to `src/content/curriculum/lessons/probability.ts`,
   touching nothing else in the file. Same command — green. Then `npx tsc --noEmit -p .`.
3. Run the check below, then write the report.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum

COMMIT: feat(lessons): retell the maximum-likelihood lesson in sieve-rack words