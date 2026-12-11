# Brief for card writers

You are writing build cards (documentation only) for the copperplate redesign.
Repository: `E:\repo\suranjan77.github.io` (Windows, PowerShell 5.1 — no `&&`).

## Hard constraints

- Create files ONLY under `docs/build/cards/` (your cards + your queue fragment).
  Never modify anything else. Never run git. Never run tests or builds — the cards
  are specs a later runner executes; there is nothing to run yet.
- You may read, grep and glob anything in the repo. Verify every fact you put in a
  card against the repo; never guess file contents, lesson fields or folder state.

## Background

Every lesson is getting a new hand-drawn "copperplate" scene. Each lesson has a
design section in `docs/lessons/<topic>.md`. The design is the single source of
truth:

- **"Its model"** — exact model API and test code. Copy the tests VERBATIM into
  the model card.
- **"Its steps"** — the lesson's step titles and challenges (a step = starting
  state + challenge; the scene never plays the moment of resolution).
- **"The picture"** — the composition and every drawn element. This drives the
  scene-frame card and one draw card per element.
- **"Its lesson text"** — the new reader-facing copy for the lesson object.

## Read first, in this order

1. `docs/build/CARD-TEMPLATE.md` — card shape, limits, per-lesson card order.
   Follow it exactly.
2. `docs/lessons/README.md` — how designs are used when writing scenes.
3. `src/viz/plate/README.md` — the kit API (controls, engine, sheet, lettering).
4. `src/viz/plate/PlateStage.tsx` — the scene host (`mount`, `host.sheet`,
   `host.controls`, `host.report`, `onStep`, caption box).
5. `docs/build/cards/K5-stage-steps.md` — a finished example card wiring
   `host.controls`.
6. Your topic design file(s) — your lessons' sections are the source of truth.
7. `src/viz/plate-lessons.ts` — the registry of plate lessons. Your task prompt
   says which of your slugs are already registered.
8. `src/content/curriculum/lessons/<topic>.ts` — where the lesson objects live
   (the fields your text card rewrites).
9. The existing lesson folders — skim each so cards describe real replacements.

## Card order per lesson (exactly this order)

1. **Model** — `model.ts` + `model.test.ts` (tests copied verbatim from the
   design's "Its model"; the card replaces the existing files).
2. **Checks** — `checks.ts` + `checks.test.ts`: export `START` per step and
   `checkMet({ step, controls, settled, seen })` per the design. NINE old
   lessons export `restsOn` from `checks.ts`: `bayes-rule`,
   `distributions-and-sampling`, `lln-and-clt`, `reverse-sampling`,
   `vectors-and-dot-product`, `matrices-as-transformations`,
   `norms-and-projections`, `eigenvectors`, `svd-low-rank` — their checks
   cards delete `restsOn` and every test that pins it. Eight of them also
   export `STATIONS` from `model.ts` (all but `matrices-as-transformations`);
   the model card replaces those files wholesale.
3. **Lesson text** — rewrite the lesson object's fields in
   `src/content/curriculum/lessons/<topic>.ts` with the design's "Its lesson
   text" copy verbatim. Before writing the card, grep the repo for the old
   phrasings (`grep -rn "<old phrase>" src --include=*.test.*`) and include the
   updated word-pinning tests in the card.
4. **Scene frame** — rewrite `Scene.tsx`: page layout, controls from
   `host.controls`, `onStep` sets `START`, `report` on settle, caption box,
   legend, title/question lettering via `engraveText`/`writeScript`/`fitLines`,
   plate border. No figures. The scene NEVER reads `host.pull`.
5. **Draw cards** — one card per drawn element named in the design's "The
   picture" (each a `draw-<part>.ts` module + its Scene wiring). Picture-native
   handles pass `draw: false` to the control and the scene draws them.
6. **Finish** — if the slug is not yet in `src/viz/plate-lessons.ts`, the card
   adds it; delete the lesson's `form.ts` (and `data.ts` only after a grep shows
   no other importer) if they exist. CHECK runs the lesson folder's full tests,
   then `npx tsc --noEmit -p .`, then `npx eslint <lesson folder>`, then
   `npm run build` (build ONLY on finish cards).

## Hard rules for every card

- Each card under ~250 lines. The Read list totals under ~1,200 lines and uses
  line ranges (`offset`/`limit`).
- One deliverable per card. The card's Files section lists exactly what the
  runner commits.
- Tests are written IN FULL inside the card, with the design's exact numbers —
  never "add a test for X".
- CHECK is one line, narrowest first: `npx vitest run <narrowest path>`, then
  `npx tsc --noEmit -p .`, then `npx eslint <folder>`. The runner wraps it in
  `cmd /c`; finish cards append `npm run build`.
- Every scene/draw card carries a behaviour checklist: refit on resize,
  focus-leave stops gestures, and a list of every `sheet.invalidate()` trigger.
- Reader-facing words stay plain: never "plate, engraving, ink, wash, roundel,
  station, ruler, mark, burnish, observation", no roman numerals, in canvas text
  or lesson copy. Internal vocabulary (plate, state, pull, hachure) is fine in
  code comments and card prose only.
- Canvas lettering only via `engraveText`/`writeScript`/`fitLines` (Bodoni Moda,
  EB Garamond, Pinyon Script).
- Medium unchanged: swelling lines via `B.*`, hatching tone, colour only as
  `Wash`; nothing fades, slides or pops.
- Desktop 1920×1080 only. Keyboard: ← → on the page still moves steps; controls
  must not swallow arrow keys unless the design says so.
- No new npm dependencies.
- The design may use internal vocabulary; your cards translate it into
  reader-facing words.

## Card header and queue fragment

Card header:

```
# Card <ID>: <short title>

Owner: qwen. Depends on: <previous card ID in the lesson, or K6 for the first
card of the topic>.
```

Card files are named `<lowercase-id>-<slug>-<part>.md`, e.g. `p1-bayes-model.md`.

Queue fragment: write `docs/build/cards/queue-<YOUR-FRAGMENT-NAME>.md` containing
ONLY pipe-table rows, one per card, in execution order:

```
| P1 | qwen | todo | `cards/p1-bayes-model.md` | Bayes · model |
```

The ID column is your assigned prefix; the card path is relative to
`docs/build/`. Do not touch `docs/build/QUEUE.md` — the lead assembles it.

## Finish

Reply with the list of card files you wrote and your queue fragment path. If you
run low on context, finish the queue fragment first, then tell me exactly which
cards remain.