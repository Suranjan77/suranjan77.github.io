# Lesson designs

One file per topic. Each file holds a design for every lesson in its topic —
the composition that replaces the lesson's ruler-and-stations plate. The
designs were made against the spec's eight worlds
(`docs/superpowers/specs/2026-12-10-lesson-compositions-design.md`) and the
plan (`docs/superpowers/plans/2026-12-10-lesson-compositions.md`); the
standing rules live in `docs/plates-direction.md` §6 (available marks) and
§7 (every lesson its own picture).

## How to use a design

1. Find the lesson's design by its slug heading.
2. Read **Honesty** first — it pins the model functions the scene must call
   and what the card's unit tests must check. The scene never invents data
   the model can give.
3. Read **Composition** as the drawing brief: every named element, its
   position in the 1920 × 1080 canvas, and what it does when state changes.
4. Read **Steps**: each design step carries the lesson's own step titles
   (`src/content/curriculum/lessons/<topic>.ts`), its starting state and its
   challenge. The lesson's claims and assumptions are unchanged by the
   design — only how the picture works.
5. **Control** says what the reader works and what the screen reader hears;
   keyboard parity is mandatory (arrows on the page still move steps).
6. **Anti-generic check** is the smell test: if the finished picture could be
   passed off as the stock figure the check names, redesign.

## Writing rules for scenes built from these designs

- Every mark comes from the shared kit (`src/viz/plate/controls/`, the engine in
  `src/viz/plate/engine/`); colours come
  from `PIGMENT` in `src/viz/plate/sheet.js`; lettering only through
  `engraveText`, `writeScript`, `fitLines`.
- Canvas words are reader-facing (plain language, no plate vocabulary, no
  roman numerals) per `docs/plates-direction.md` §11.
- Nothing fades, slides or pops to explain; the state changes and the marks
  redraw. Handles drawn in the picture pass `draw: false` and the scene
  draws them.
- The scene never reads `host.pull`; the model is the only source of truth.

## Status

All 46 lessons designed (commit `4dec146` and earlier on
`redesign/atlas-of-plates`). Build cards for each design are queued in
`docs/build/QUEUE.md`; the queue runs before the lessons are rebuilt onto
these designs.