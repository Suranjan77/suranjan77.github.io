# Card A3: vectors-and-dot-product lesson text — sundial, panel and word-rose

Owner: qwen. Depends on: A2.

## Goal

Update the picture-describing fields of the `vectors-and-dot-product` lesson entry in `src/content/curriculum/lessons/linear-algebra.ts` (`interaction`, each step's `prompt` and `observe`, and `codex`) so they describe the sundial, inlaid marble panel, component strip, word-rose and slate ledger instead of the old slider, Fig. 1 / Fig. 3 and buttons. Leave `title`, `question`, `summary`, `maths`, `claim`, `assumptions`, `references`, `inAI`, `tags`, `minutes`, `prerequisites`, `status` and `phase` untouched. Add a word-pinning test `src/content/curriculum/vectors-lesson.test.ts`.

## Read

- `docs/lessons/linear-algebra.md` lines 23–111 — Subject, Composition, Control, Steps 1–6, Honesty.
- `src/content/curriculum/lessons/linear-algebra.ts` lines 6–82 — the `vectors-and-dot-product` entry.
- `docs/build/cards/p82-mle-lesson-text.md` — the word-pinning test pattern.

## Files

- Modify: `src/content/curriculum/lessons/linear-algebra.ts` (only the `vectors-and-dot-product` entry: `interaction`, six `prompt`s, six `observe`s, three `codex` entries)
- Create: `src/content/curriculum/vectors-lesson.test.ts`

## Interface

Plain reader-facing words only — no "plate", "engraving", "ink", "wash", "roundel", "station", "ruler", "mark", "burnish", "observation", "slider", "Fig. 1", "Fig. 3", or roman numerals.

Exact replacements inside the `slug: "vectors-and-dot-product"` object:

**`interaction`**:
```ts
    interaction:
      "Drag rod a around the sundial to swing its angle or change its length, and watch the marble panel and component strip move together. On the right, turn the query rod around the word-rose (or press [ and ]) and flip between reach and direction.",
```

**Steps (`prompt` and `observe` only; keep every `title` and `claim` verbatim)**:

- Step 1 (*Two arrows*):
  - `prompt`: `"Compare the two ways of counting the area: the panel and the strip."`
  - `observe`: `"The marble panel under b, a's shadow times |b|, and the component strip beneath the dial, a₁b₁ + a₂b₂, give the same area: the dot product counted two ways."`
- Step 2 (*Edge on*):
  - `prompt`: `"Swing a until it casts no shadow on b."`
  - `observe`: `"At a right angle the plumb line drops straight onto the pivot, the shadow disappears, and the panel empties: a dot product of zero."`
- Step 3 (*Behind*):
  - `prompt`: `"Find where the area turns negative."`
  - `observe`: `"Past 90° the shadow falls behind the pivot and the panel flips to cross-hatched red: negative area."`
- Step 4 (*Twice as long*):
  - `prompt`: `"Double a and read the numbers."`
  - `observe`: `"Doubling rod a doubles the panel and the dot product, while the cosine reading beside the dial does not move: cosine depends on direction alone."`
- Step 5 (*The words*):
  - `prompt`: `"Turn the query until a different word leads the ledger."`
  - `observe`: `"Ten mason's words radiate from the brass rose; the slate ledger ranks them by their dot product with the query. Turn the query and the leader changes."`
- Step 6 (*Cosine*):
  - `prompt`: `"Set every rod to unit length and find a query where length changed the order."`
  - `observe`: `"Flipping to by direction shrinks every word-rod to the unit rim so the ledger ranks by cosine alone. For some queries a longer word led by reach while a nearer word leads by direction."`

**`codex`**:
```ts
    codex: [
      "Think of the dot product as an area on the sundial. The shadow that rod a casts along b, times the length of b, is the inlaid marble panel under b; counting the same quantity by components, a₁b₁ + a₂b₂, splits it into two pieces along the strip below the dial. Past 90° the shadow falls behind the pivot and the panel turns cross-hatched red: negative area.",
      "Beside the dial, the cosine reading divides out both lengths so it measures direction alone — doubling rod a doubles the panel without moving the cosine. On the right, the word-rose and slate ledger rank ten toy words against a turning query; switching from by reach to by direction sets every rod to unit length, which is how semantic search compares meanings in many dimensions.",
      "Exact. Every dot product, shadow and cosine is computed from the rods drawn. The ten mason's words are hand-placed toy examples in two dimensions; real embeddings have hundreds of dimensions and are learned, but the geometry of the ranking is the same.",
    ],
```

## Tests (copy exactly)

Create `src/content/curriculum/vectors-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("vectors-and-dot-product")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  ...(lesson.codex ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("vectors-and-dot-product lesson — A3: sundial and word-rose copy", () => {
  it("contains no old-picture or forbidden reader-facing words", () => {
    expect(everyString).not.toMatch(/slider|fig\.|plate|engrav|ink|wash|roundel|station|ruler|burnish|observation/i);
  });

  it("names the sundial, panel, strip, word-rose and ledger", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["sundial", "panel", "strip", "word-rose", "ledger", "pivot", "direction"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the six step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Compare the two ways of counting the area: the panel and the strip.",
      "Swing a until it casts no shadow on b.",
      "Find where the area turns negative.",
      "Double a and read the numbers.",
      "Turn the query until a different word leads the ledger.",
      "Set every rod to unit length and find a query where length changed the order.",
    ]);
  });

  it("preserves the step titles and opening question", () => {
    expect(lesson.question).toBe("How can a single number say how alike two vectors are?");
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Two arrows",
      "Edge on",
      "Behind",
      "Twice as long",
      "The words",
      "Cosine",
    ]);
  });
});
```

## Steps

1. Create `src/content/curriculum/vectors-lesson.test.ts` and run `npx vitest run src/content/curriculum/vectors-lesson.test.ts` (red on old strings).
2. Apply the exact replacements in `src/content/curriculum/lessons/linear-algebra.ts` (touching only `vectors-and-dot-product`).
3. Run the CHECK below.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src/content/curriculum
COMMIT: feat(lessons): rewrite vectors-and-dot-product copy for sundial and word-rose
