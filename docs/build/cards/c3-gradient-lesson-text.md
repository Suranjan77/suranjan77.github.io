# Card C3: the gradients lesson text — survey map, brass compass, sighting arm

Owner: qwen. Depends on: C2.

## Goal

Rewrite the gradients lesson's reader-facing strings so they describe the plate the
queue is building — a hachured survey map of a hill country, a brass pin with a
compass whose needle points uphill, a swingable sighting arm, two slice strips and a
plumb ledger — instead of the old picture of a white point, an amber arrow, a blue
handle and dashed paths. The scope is six things in `src/content/curriculum/lessons/calculus.ts`:
the `interaction` string (line 72), each step's `prompt` (lines 89, 94, 99, 104, 109 —
all five still say "white point", "amber arrow", "blue direction handle", "dashed paths")
and the observes of steps 2 and 3 (lines 95 and 100 — "brighter (higher) ground" and a
"They" whose antecedent is the old white line). The step `title`s are the design's and
stay. The `summary` (lines 70–71), observes of steps 1, 4 and 5, `maths`, `question`,
`inAI`, `tags` and `references` are pure maths with no old-picture vocabulary and stay
untouched. The three `assumptions` (lines 113–117) are rewritten: the first still pins
a 121 × 121 grid that C1's model replaced with a 200 × 132 sampled grid, and the second
still describes "the gradient arrow".

## Read

- `docs/lessons/calculus.md` lines 82–104 — the five steps: every challenge line in
  this card is quoted word for word from here ("Walk the pin east, then north, and
  watch each strip"; "Move the pin until the compass needle points at the summit"; …).
- `docs/lessons/calculus.md` lines 106–116 — Honesty: the needle's capped scale, the
  sampled-grid contours that can waver by less than a grid cell, the track that stops
  short rather than overshooting. These are what the rewritten assumptions say.
- `docs/lessons/calculus.md` lines 27–33 and 54–65 — the picture in plain terms: the
  strokes point down the fall line and weight with steepness, the strips are the ground
  cut along each axis through the pin, the ledger reads steepness as a plumb swing.
- `src/content/curriculum/lessons/calculus.ts` lines 64–122 — the lesson as it stands:
  `interaction` 72, `steps` 86–112, `assumptions` 113–117.
- `docs/build/cards/p62-entropy-lesson-text.md` lines 5–66 and 69–141 — the pattern:
  rewrite only fields carrying old-picture words or stale facts, quote the design's
  challenges verbatim, and pin the result in a `<topic>-lesson.test.ts`.

## Files

- Modify: `src/content/curriculum/lessons/calculus.ts`
- Create: `src/content/curriculum/gradients-lesson.test.ts`

## Interface

Every replacement string, verbatim. Plain words only — no plate, engraving, ink, wash,
station, ruler, mark, burnish; and no vocabulary from the old picture: no "white point",
no "amber arrow", no "blue handle", no "dashed paths", no "brighter". The five prompts
are the design's challenge lines (calculus.md 83, 87–88, 91–92, 95–96, 100–101), word
for word.

**`interaction`** (replaces line 72):

```ts
    interaction:
      "Step through five steps on a hachured survey map of a hill country: every foot of ground carries a short stroke that points down the fall line, and the strokes bunch where the ground is steep; fine lines join equal heights. A brass pin with a compass stands on the map — drag it anywhere and the needle points uphill. A second ring round the pin is a sighting arm you swing around: the climb along it is written at its tip. Under the map, two strips show the ground cut east–west and north–south through the pin, each with its slope named at the right end. The ledger on the right reads steepness as a plumb swing and the climb as chalk figures; a magnified inset squares the corner where the needle meets a contour.",
```

**The five `prompt`s** — the design's challenges, word for word:

1. `"Walk the pin east, then north, and watch each strip."`
2. `"Move the pin until the compass needle points at the summit."`
3. `"Walk the pin along a contour, then step across it."`
4. `"Swing the arm until the climb is as large as it can be, then as negative as it can be."`
5. `"Walk the pin by following the needle, then reverse it."`

**The observes of steps 2 and 3** (the design's step-2 line "it grows where hachures
bunch and shrinks on gentle ground", in plain words; step 3 keeps its maths clause and
loses the dangling "They"):

1. *(step 1 unchanged — pure maths, no old picture.)*
2. `"The needle stacks the two partials into one direction: uphill. Where the ground is steep the strokes bunch and the needle grows; on gentle ground it shrinks."`
3. `"The needle and a contour always meet at a right angle: along a contour the height does not change, so all the change is across it."`
4. *(step 4 unchanged — pure maths.)*
5. *(step 5 unchanged — "paths" here means the flow lines, plain enough; the old "dashed" was only in the prompt.)*

**The three `assumptions`** (replacing lines 113–117; the design's own honesty pins,
minus the vocabulary a reader would trip on):

```ts
    assumptions: [
      "The hill is a smooth closed-form surface with an exact gradient; the contour lines are cut by marching squares on a 200 × 132 grid, so a line can waver by less than a grid cell where the ground bends hard.",
      "The compass needle is drawn at a fixed, capped scale: on very steep ground it is shorter than the steepness it stands for, and the figures beside the pin carry the true value.",
      "The pin's track takes short fixed steps along the normalised gradient and stops short of a summit or pit rather than overshooting it.",
    ],
```

## Tests (write in full, exact)

Create `src/content/curriculum/gradients-lesson.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("gradients")!;

/* Only the strings C3 rewrites: interaction, the five prompts and the
   observes of steps 2 and 3, plus the three assumptions. Titles, the
   observes of steps 1, 4 and 5, summary, maths, inAI and references
   keep their words on purpose and are not tested here. */
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  ...(lesson.assumptions ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("gradients lesson — C3: describes the survey map and brass compass the plate draws", () => {
  it("has no vocabulary from the old point-and-arrow picture", () => {
    expect(everyString).not.toMatch(/\bwhite\b|\bbrighter|\bamber\b|\bdashed\b|\barrow\b/i);
    expect(everyString).not.toMatch(/plate|engrav|\bink\b|wash|burnish|station|ruler/i);
  });

  it("names the survey-map picture the plate draws", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["hachured", "pin", "needle", "contour", "brass"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the five challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Walk the pin east, then north, and watch each strip.",
      "Move the pin until the compass needle points at the summit.",
      "Walk the pin along a contour, then step across it.",
      "Swing the arm until the climb is as large as it can be, then as negative as it can be.",
      "Walk the pin by following the needle, then reverse it.",
    ]);
  });

  it("keeps the maths-only observes and every title", () => {
    expect(lesson.steps![0].observe).toBe(
      "Each strip is the surface cut along one axis through the point. The slope of each cut is a partial derivative.",
    );
    expect(lesson.steps![3].observe).toBe(
      "The slope along u is ∇f · u. It peaks at |∇f| when u lines up with the gradient, is zero along the contour and most negative straight against it.",
    );
    expect(lesson.steps![4].observe).toBe(
      "Following −∇f leads downhill into a pit, following ∇f climbs to a peak. Both paths cross every contour at right angles.",
    );
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Slices give partial derivatives",
      "Stack them into the gradient",
      "Perpendicular to the contours",
      "Slope in any direction",
      "Follow it",
    ]);
  });

  it("keeps summary and the maths alone, and pins the new grid", () => {
    expect(lesson.summary).toBe(
      "A partial derivative is the slope along one axis with the others held still. Stack them into a vector and you get the gradient: it points uphill, its length is the steepness and it is perpendicular to the contour lines.",
    );
    expect(lesson.maths).toHaveLength(3);
    expect(lesson.assumptions![0]).toContain("200 × 132");
    expect(lesson.assumptions![1]).toContain("capped scale");
    expect(lesson.assumptions![2]).toContain("stops short");
  });

  it("keeps every step's challenge and observation substantial", () => {
    expect(lesson.steps).toHaveLength(5);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});
```

Why these strings: the prompts are the design's challenge lines quoted word for word,
exactly as P62 did for entropy; the two rewritten observes carry only what C4 will draw
(a needle that grows where strokes bunch; a needle-and-contour right angle), and steps
1, 4 and 5 keep their pure-maths text because no old-picture word survives in them. The
assumptions now say what the model actually does — a 200 × 132 sampled grid from C1's
`contourLevels`, a capped needle scale, a track that stops short — matching the Honesty
section line for line.

## Steps

1. Create the test file above. Run
    `npx vitest run src/content/curriculum/gradients-lesson.test.ts` — red: the old
    strings say "white point", "amber arrow", "blue direction handle" and "dashed paths".
2. Rewrite `interaction`, the five `prompt`s, the observes of steps 2 and 3 and all
    three `assumptions` in `calculus.ts` to the strings in Interface, verbatim. Touch
    nothing else in the gradients lesson object — not its `summary`, not its titles, not
    any other lesson.
3. Same vitest command — green. Then `npx tsc --noEmit -p .`.
4. Run the CHECK below, then write the report.

CHECK: npx vitest run src/content/curriculum/gradients-lesson.test.ts && npx tsc --noEmit -p . && npx eslint src/content/curriculum

COMMIT: feat(lessons): retell the gradients lesson in survey-map words