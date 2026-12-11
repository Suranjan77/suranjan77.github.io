# Every lesson its own picture: implementation plan

> **For agentic workers:** the code in this plan is built by the **local agent**, one card
> at a time, through `tools/run-cards.ps1`. Lead tasks (`L…`) are done in a Claude session.
> Steps use checkbox (`- [ ]`) syntax. **This is the only plan in the repository.** Its
> task list is [docs/build/QUEUE.md](../../build/QUEUE.md).

**Goal:** free each lesson from the fixed template, so every lesson gets its own
composition and controls. This happens in four moves:

1. The kit lets a scene choose its controls, step count and caption place.
2. Two proof lessons show the bar: Bayes' rule redesigned, and gradients new.
3. Every lesson design is rewritten.
4. The local agent builds every lesson; the user reviews everything once, at the end.

**Architecture:** steps already live in the lesson (`?step=`, Back/Next). The ruler
(`pull.js`) stops being the step control and is made only when an old scene asks for it.
A control registry (`src/viz/plate/controls/`) gives scenes five accessible controls.
Each control draws on the canvas and has a hidden, focusable proxy in the overlay for
keyboard and screen reader. New scenes are split into a small `Scene.tsx` and one
`draw-<part>.ts` per drawn element, so every file the local agent touches stays small.

**Tech stack:** Next.js 16, React 19, TypeScript, the canvas engine in
`src/viz/plate/engine/` (JS), Vitest (jsdom), Playwright.

**Spec:** [docs/superpowers/specs/2026-12-10-lesson-compositions-design.md](../specs/2026-12-10-lesson-compositions-design.md).
It holds the bar, the anti-goals, the eight topic worlds, the per-lesson starting
subjects and the seven-part lesson design format.

## Who does what

| Who | Does |
| --- | --- |
| **Local agent:** Qwen 4, 8-bit quant (unsloth), in opencode, with a 64k context | Every code card (`K…`, `B…`, `G…`, and later each lesson's cards). One card per fresh session. |
| **Lead:** a Claude session | Lesson designs, cards, reviews of the agent's work and screenshots, rules docs. Designs stay with the lead: the user's bar is originality, and a design can't be checked by a test. |
| **User** | One review, after everything is built (U1). No stops on the way. |

## How the local agent runs

The agent's context is 64k tokens, and opencode's own prompt takes part of that. So
nothing relies on the agent remembering across tasks:

- **One card, one fresh session.** The runner starts opencode once per card, with only
  [RULES.md](../../build/RULES.md) and the card to read. No compaction, and no drift
  between cards.
- **Cards are self-contained and small** ([CARD-TEMPLATE.md](../../build/CARD-TEMPLATE.md)):
  - one deliverable;
  - a reading list of at most about 1,200 lines, with line ranges;
  - new files at most about 250 lines;
  - tests given in full;
  - every design decision already made;
  - one `CHECK:` line and one `COMMIT:` line.
- **The runner checks and commits.** The agent never runs git. The runner requires
  `STATUS: done` in the agent's report, runs the card's `CHECK:` itself, then commits the
  card's files, the report and the queue row. Any failure stops the run with the tree
  as it is.
- **When a card fails,** the lead reads `docs/build/reports/<id>.md` and the diff. Then the
  lead clarifies or splits the card and runs it again, or finishes it in a Claude session.
  Before re-running, restore the card's files (`git checkout -- <files>` and delete files
  it created).

Run it from the repository root, with the opencode id of the local model:

```powershell
powershell -ExecutionPolicy Bypass -File tools/run-cards.ps1 -Model "<provider/model id>"
```

Add `-One` to run a single card.

## Global constraints

- **The medium doesn't change.** plates-direction.md §2, §5 and §10: swelling lines
  through `B.*`, tone by hatching, colour only as a `Wash` on the thing taught, and
  nothing fades, slides or pops.
- **Canvas lettering stays** in Bodoni Moda, EB Garamond and Pinyon Script through
  `engraveText`. `src/viz/plate/fonts.css` and the engine's text code are not touched.
- **Reader-facing words** follow plates-direction.md §11: plain lesson words. No plate,
  engraving, ink, wash, roundel, station, ruler, mark, burnish, observation or roman
  numerals in anything a reader sees, including canvas text, notes and aria text.
- **No stock pictures** (spec, "Anti-goals"). Every lesson design carries an
  anti-generic check.
- **Desktop landscape only,** in a world of 1920 × 1080.
- **Accessible controls.** Every control works from the keyboard and has a screen-reader
  value text. ← → on the page still move steps.
- **What a step is.** A step is a starting state plus a challenge. Arriving at it sets
  the starting state, and never performs the moment for the reader.
- **No new npm dependencies.**

## Review focus

These are the things most likely to break for a reader that no single card's test proves.
Each is pinned by a test in the card named.

1. **Arrow keys inside a control.** ← → on a control's proxy move the control, not the
   step. Pinned by K2 (keys are consumed) and K5 ("arrow keys on a control do not change
   the lesson step").
2. **A deep link to a step on a lesson with fewer than six steps** lands on that step's
   start, without playing the moment. Pinned by K5 ("a deep link to step 3 of 4"), and by
   each lesson's checks card: "not met at `START`".
3. **A press near two controls** goes to the nearest, and never to both. A press on empty
   paper goes to the free-drag handler. Pinned by K1.
4. **Leaving the lesson by client-side navigation** leaves no proxies, listeners or frame
   callbacks behind. Pinned by K1 (dispose), K2 (dispose) and K5 (unmount).
5. **The nine lessons not yet redesigned** keep their ruler, `?p=` and `window.sketch`.
   Pinned by the existing PlateStage tests in K5, and by `e2e/plate.spec.ts` in L1.

---

## Part A: the kit

### Tasks K1–K6 (local agent)

The cards are in `docs/build/cards/`:

| Card | Makes |
| --- | --- |
| K1 | `controls/registry.js`: routes presses to controls, holds their proxies, draws and disposes them |
| K2 | `controls/path.js`: a handle dragged along the lesson's own curve, with snaps, play and URL start |
| K3 | `controls/point.js` and `choice.js`: a point in a box; a choice between drawn things |
| K4 | `controls/dial.js`, `hold.js` and `index.js`: a dial over an arc; press-and-hold |
| K5 | `PlateStage.tsx`: `host.controls`; the ruler only on request; steps, `setStep` and `window.sketch` without a ruler |
| K6 | `PlateStage.tsx`: `host.captionBox`; the focus ring CSS; kit README |

### Task L1: review the kit (lead): done 11 Dec 2026

- [x] **Step 1: Read the diffs** of K1–K6 against their cards, looking for added behaviour
  the cards didn't ask for, a changed test, or changed reader-facing words.
- [x] **Step 2: Check the old lessons still run.** Serve the build (`npm run serve:static`)
  and run `npx playwright test e2e/plate.spec.ts --grep-invert phone`. Expected: pass.
- [x] **Step 3: Try the controls by hand.** In the browser pane, drop a throwaway scene
  using all five controls into a scratch lesson on a branch that is thrown away
  afterwards. Check drag, keyboard and the focus ring.
- [x] **Step 4: Mark L1 done** in the queue.

---

## Findings from the kit review (L1, 11 Dec 2026)

**Result:**
- The agent built K1–K6 with every test copied exactly from the cards. Five cards passed
  first time; K5 needed one fix.
- After the lead's fixes: 1,779 unit tests pass, the build passes, and
  `e2e/plate.spec.ts` passes 4 of 4 (the phone test is excluded).
- By hand in the browser, dragging the path handle, the dial and the point, and clicking
  the choice, each gave the exact value expected: 0.50, 4.99, (1301, 351) and "c".
- The kit is good enough to build the lessons on.

What went wrong, and what changed because of it:

| # | Finding | Cause | Fixed | Changed in the plan |
| --- | --- | --- | --- | --- |
| 1 | A control's keyboard proxy stayed where it was when the canvas was refitted (window resize), so the focus ring could sit off the handle. | The K2–K4 cards said to place the proxy "on creation and whenever the value changes", not on a refit. | Lead: each control has `place()`, and `registry.draw` calls it before drawing. Test added. | CARD-TEMPLATE now has a behaviour checklist (refit, focus loss, redraw) every card must answer. |
| 2 | A free drag (a press on empty paper) didn't ask for a redraw while moving. | K1 said to redraw only on release. | Lead: the registry redraws on every free-drag move. Test added. | Same checklist. |
| 3 | A press-and-hold kept filling if keyboard focus left it while Space was held. | K4 didn't say what focus loss does. | Lead: losing focus releases the hold. Test added. | Same checklist. |
| 4 | The end-to-end test "one codex on the page" looked for the old panel label "Explanation of the Plate". | The lead's wording change on 10 Dec (351ff34) renamed it without running the end-to-end tests. | Lead: the test now looks for "Explanation". | The final pass runs the end-to-end tests, and so does the lead after any change to words a reader sees. |
| 5 | The agent's shell (Windows PowerShell 5.1) rejects `&&`, so it ran each CHECK in parts. | The cards' CHECK lines are written for `cmd`. | Nothing broke: the runner uses `cmd /c`. | RULES.md tells the agent to run CHECK as `cmd /c "<CHECK>"`. |
| 6 | The default handles of the path, point and dial are drawn with plain strokes, ported from the ruler, not with the burin. | K2 said to port `pull.js`'s mark. | Kept, as the one exception, like the ruler. | RULES.md states the exception. A lesson whose handle is part of the picture passes `draw: false` and draws its own. |
| 7 | Hand-testing with the browser pane's size emulation scaled the page, so clicks missed the handles. | Pane emulation, not the kit. | — | Hand tests run at the pane's own size. |

---

## Part B: every design and every card, before the build (lead)

**No review stops on the way.** The user reviews everything once, at the end (U1). So the
lead writes all the designs and all the cards first. After that, the local agent can run
the whole queue unattended.

### Task L2: every lesson's design

Write each lesson's design in `docs/lessons/<topic>.md`, in the spec's seven-part format:
subject, moment, composition with world coordinates for every element, control, steps,
honesty, and the anti-generic check. Write the two proof lessons first: they set the
standard for the rest.

- [ ] **Bayes' rule** (`probability.md`).
  - Starting point from the spec: a town plan of a thousand households, run through a
    sieve (the test) that also lets false alarms through into the cart. Shake the sieve,
    turn the prevalence wheel. The moment: the cart is mostly healthy people.
  - The correspondence is exact:
    - households = 1,000 people;
    - the ill = prevalence × 1,000;
    - the sieve passes the ill with probability = sensitivity, and the healthy with
      1 − specificity;
    - the cart = the positives;
    - the ill in the cart ÷ the cart = the posterior.
  - The anti-generic check names "a 2×2 confusion grid" and "a bar of priors".
- [ ] **Gradients** (`calculus.md`).
  - Starting point from the spec: a hachured survey map, with a walker's compass that
    points uphill. The moment: the needle always crosses the contour at a right angle.
  - The correspondence is exact:
    - hachure direction = −∇f;
    - hachure weight ∝ |∇f|;
    - contours = level sets;
    - the needle = ∇f at the walker;
    - the climb in direction u = ∇f · û.
  - The anti-generic check names "a rainbow contour plot with a quiver of arrows".
- [ ] **The other 44, one topic at a time,** each inside its world from the spec. Each
  lesson keeps what it must teach: the steps, claims and assumptions in its lesson object
  in `src/content/curriculum/lessons/`. How it looks and how it is controlled is new.

| File | Lessons |
| --- | --- |
| `probability.md` | distributions and sampling, LLN and CLT, entropy, maximum likelihood |
| `linear-algebra.md` | vectors, norms, matrices, eigenvectors, SVD |
| `calculus.md` | derivatives, chain rule, Jacobians, Taylor, optimisers |
| `classical-ml.md` | regression, bias–variance, k-NN, SVM, decision trees, random forests |
| `deep-learning.md` | universal approximation, backprop, convolutions, RNN/LSTM, residuals, VAE, GANs |
| `diffusion.md` | forward noising, score, reverse sampling, guidance, training objective |
| `language-models.md` | tokenisation, embeddings, self-attention, multi-head and position, transformer block, next-token training, sampling, RLHF |
| `optimisation.md` | local search, genetic algorithm, particle swarm, annealing |

- [ ] **Gate each file:**
  - every section has all seven parts;
  - none of `(330, 420)`, `(900, 520)`, `(1565, 470)` or "six stations" appears;
  - each anti-generic check names a real stock picture;
  - comparing the compositions side by side, no two lessons in a topic match.
- [ ] **Commit each topic:** `docs: <topic> lessons designed in the <world>`.

### Task L3: the rules docs

- [ ] **Rewrite plates-direction.md §7** as "Every lesson its own picture". Cover:
  - the bar;
  - the anti-goals;
  - the eight worlds;
  - what stays common;
  - links to the spec and the proof lessons' designs.
- [ ] **Update §6.** Its grammar becomes a list of available marks: "the subject decides
  which marks it needs".
- [ ] **Add `docs/lessons/README.md`** covering the seven-part format, one file per
  topic, and the controls available.

### Task L4: every card

Write each lesson's cards with CARD-TEMPLATE.md's per-lesson table and behaviour
checklist, then add their rows to the queue between L4 and L5. The order is Bayes,
gradients, then topic by topic.

- [ ] **Pin the proof lessons' numbers in their cards:**
  - **Bayes, model card:** `town(prevalence, n = 1000, seed)`,
    `sift(households, sensitivity, specificity, seed)` and
    `posterior(prevalence, sensitivity, specificity)`.
    Tests: `posterior(0.01, 0.9, 0.95) ≈ 0.1538`, and at prevalence 0.01, `sift` passes
    9 ill and 50 healthy out of 1,000.
  - **Bayes, checks card:** `START` per step, and
    `checkMet({ step, controls, settled, seen })`. One test per step: not met at `START`,
    met by the intended action. Delete `STATIONS` and `restsOn` with their tests.
  - **Bayes, lesson text card:** update the tests that pin the old words. Find them with
    `grep -rn "thousand people" src --include=*.test.*`.
  - **Gradients, model card:** pin `f(x, y)` and `grad(x, y)` (analytic),
    `contourLevels(step)` and `climb(x, y, u)`. Tests: `grad` matches central
    differences of `f` to 1e-4 at five points; `climb` at u = ∇f equals |∇f|;
    |∇f| < 1e-6 at the saddle.
  - **Every scene card:** the scene never reads `host.pull`.
  - **Every lesson's finish card:** registers the slug in `src/viz/plate-lessons.ts` if
    it is new. It deletes the lesson's `form.ts` and `data.ts` after a grep shows no
    other importer.
- [ ] **Closing cards, after the last lesson:**
  - delete `src/viz/plate/pull.js`, the lazy `host.pull` and the ruler tests;
  - delete the particle field: `src/features/field/`, `FieldProvider` in
    `src/app/(site)/layout.tsx`, `LessonHud`, `HudSceneLayout`, `viz/kit/controls`,
    `hooks`, `tokens`, the `.hud-*` rules and the `[data-night]` scope in `site.css`;
  - delete `sketches/plates/` once nothing imports from it.

---

## Part C: the build (local agent)

- [ ] **Run the queue** with `tools/run-cards.ps1`. It goes through every card row
  without stopping for review.
- [ ] **When the runner stops on a failed card,** the lead reads the report and the diff.
  The lead then clarifies or splits the card, or finishes it in a Claude session. Each
  such case gets a line in the findings below, and its lesson goes into the
  card template if it will recur.

---

## Part D: the review, after everything is built

### Task L5: the lead's final pass

- [ ] **Run every check:** `npx tsc --noEmit -p .`, `npx eslint src`, `npx vitest run`,
  `npm run build`, `npm run budget`, and the end-to-end tests (`npm run serve:static`,
  then `npx playwright test --grep-invert phone`).
- [ ] **Screenshot every step of every lesson** at 1920 × 1080, at the pane's own size.
  Check each against its design, plates-direction §10 and §11, and the spec's anti-goals:
  overlaps, clipped text, even-width strokes, flat fills, labels on figures, plate words,
  stock pictures.
- [ ] **Record every finding** in a findings table like L1's. Write fix cards, and run
  them.

### U1: the user reviews everything

- [ ] **Show the user the lessons** in the browser pane, with the findings table and the
  step screenshots.
- [ ] **Turn the user's notes into fix cards** and run them.

---

## After the review

- **Before merging into `main`:** subset the canvas fonts in `src/viz/plate/fonts/`
  (the site faces already come subset from `next/font`), then pass `npm run budget` and
  `npm run test:e2e`.
- **Next version:** phones and tablets, with portrait layouts per lesson, touch checked on
  devices, and `e2e/smoke.spec.ts` "fits a phone".
- **Open questions for the user:**
  - Two tracked PDFs in `_temp/` sit in a public repository. Should they be moved,
    deleted, or left?
  - Should the history be rewritten to drop about 100 MB of old screenshots?
