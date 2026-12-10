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
4. The user reviews all 46 designs at once.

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
| **User** | Two review stops: the proof lessons (U1) and all 46 designs (U2). |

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

### Task L1: review the kit (lead)

- [ ] **Step 1: Read the diffs** of K1–K6 against their cards, looking for added behaviour
  the cards didn't ask for, a changed test, or changed reader-facing words.
- [ ] **Step 2: Check the old lessons still run.** Serve the build (`npm run serve:static`)
  and run `npx playwright test e2e/plate.spec.ts --grep-invert phone`. Expected: pass.
- [ ] **Step 3: Try the controls by hand.** In the browser pane, drop a throwaway scene
  using all five controls into a scratch lesson on a branch that is thrown away
  afterwards. Check drag, keyboard and the focus ring.
- [ ] **Step 4: Mark L1 done** in the queue.

---

## Part B: the two proof lessons

The lead designs each one and turns the design into cards. The agent builds it card by
card, and the lead reviews screenshots of every step. New lesson designs live in
`docs/lessons/<topic>.md`.

### Task L2: Bayes' rule, design and cards (lead)

- [ ] **Step 1: Write the design** in `docs/lessons/probability.md`, using the spec's
  seven-part format: subject, moment, composition with world coordinates for every
  element, control, steps, honesty, and the anti-generic check.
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
  - The step count comes from the idea, not from six.
- [ ] **Step 2: Gate the design.**
  - All seven parts are there.
  - No coordinate repeats the old template's (330, 420), (900, 520) or (1565, 470).
  - The anti-generic check names "a 2×2 confusion grid" and "a bar of priors", and says
    why this is neither.
- [ ] **Step 3: Write cards B1…Bn** from CARD-TEMPLATE.md's per-lesson table, and add
  their rows to the queue after L2. Pin these in them:
  - **B1 (model):** `town(prevalence, n = 1000, seed)`, `sift(households, sensitivity,
    specificity, seed)` and `posterior(prevalence, sensitivity, specificity)`.
    Tests: `posterior(0.01, 0.9, 0.95) ≈ 0.1538`, and at prevalence 0.01, `sift` passes
    9 ill and 50 healthy out of 1,000.
  - **B2 (checks):** `START` per step, and
    `checkMet({ step, controls, settled, seen })`. One test per step: not met at `START`,
    met by the intended action. Delete `STATIONS` and `restsOn` with their tests.
  - **B3 (lesson text):** update the tests that pin the old Bayes words. Find them with
    `grep -rn "thousand people" src --include=*.test.*`.
  - **B4 onward (scene):** the scene never reads `host.pull`.
- [ ] **Step 4: Mark L2 done** and run the agent.

### Task L3: Bayes' rule, review (lead)

- [ ] **Step 1: Screenshot every step.** Serve the build, then open
  `/atlas/probability/bayes-rule?step=N` for every step at 1920 × 1080, waiting 6 s each.
- [ ] **Step 2: Check each step** against the design, plates-direction §10 and the spec's
  anti-goals: overlaps, clipped text, even-width strokes, flat fills, labels on figures,
  and plate words. Write fix cards (B-fix rows) or fix it here.
- [ ] **Step 3: Mark L3 done.**

### Task L4: gradients, design and cards (lead)

- [ ] **Step 1: Write the design** in `docs/lessons/calculus.md`.
  - Starting point from the spec: a hachured survey map, with a walker's compass that
    points uphill. The moment: the needle always crosses the contour at a right angle.
  - The correspondence is exact:
    - hachure direction = −∇f;
    - hachure weight ∝ |∇f|;
    - contours = level sets;
    - the needle = ∇f at the walker;
    - the climb in direction u = ∇f · û.
  - Use 3D only if the design argues that depth is the idea.
- [ ] **Step 2: Gate the design.** The anti-generic check names "a rainbow contour plot
  with a quiver of arrows".
- [ ] **Step 3: Write cards G1…Gn** and add their rows.
  - **G1 (model):** pin `f(x, y)` and `grad(x, y)` (analytic), `contourLevels(step)` and
    `climb(x, y, u)`. Tests: `grad` matches central differences of `f` to 1e-4 at five
    points; `climb` at u = ∇f equals |∇f|; |∇f| < 1e-6 at the saddle.
  - **Last card:** adds `"gradients"` to `src/viz/plate-lessons.ts`, and deletes
    `src/viz/calculus/gradients/form.ts` after a grep shows no other importer.
- [ ] **Step 4: Mark L4 done** and run the agent.

### Task L5: gradients, review (lead)

The same steps as L3, with the path `/atlas/calculus/gradients`.

### U1: STOP, the user reviews the two proof lessons

- [ ] **Show both lessons** in the browser pane at 1920 × 1080, and send the step screenshots.
- [ ] **Revise until the user approves.** If the user rejects the approach itself, return to
  the spec. Nothing in Part C starts before approval.

---

## Part C: every lesson's design (lead)

### Task L6: the rules docs

- [ ] **Step 1: Rewrite plates-direction.md §7** as "Every lesson its own picture". Cover:
  - the bar;
  - the anti-goals;
  - the eight worlds, one paragraph each;
  - what stays common;
  - links to the spec and to the two proof lessons.
- [ ] **Step 2: Update §6.** Its grammar becomes a list of available marks: "the subject
  decides which marks it needs".
- [ ] **Step 3: Add `docs/lessons/README.md`** covering:
  - the seven-part format;
  - one file per topic, each opening with the topic's world, its pigment and the lessons
    in reading order;
  - the controls available.

### Tasks L7–L14: one topic per task

Rewrite every lesson's design in `docs/lessons/<topic>.md`, inside the topic's world from
the spec. Each lesson keeps what it must teach: the steps, claims and assumptions in its
lesson object in `src/content/curriculum/lessons/`. How it looks and how it is controlled
is new.

| Task | File | Lessons |
| --- | --- | --- |
| L7 | `probability.md` | distributions and sampling, LLN and CLT, entropy, maximum likelihood (Bayes is done) |
| L8 | `linear-algebra.md` | vectors, norms, matrices, eigenvectors, SVD |
| L9 | `calculus.md` | derivatives, chain rule, Jacobians, Taylor, optimisers (gradients is done) |
| L10 | `classical-ml.md` | regression, bias–variance, k-NN, SVM, decision trees, random forests |
| L11 | `deep-learning.md` | universal approximation, backprop, convolutions, RNN/LSTM, residuals, VAE, GANs |
| L12 | `diffusion.md` | forward noising, score, reverse sampling, guidance, training objective |
| L13 | `language-models.md` | tokenisation, embeddings, self-attention, multi-head and position, transformer block, next-token training, sampling, RLHF |
| L14 | `optimisation.md` | local search, genetic algorithm, particle swarm, annealing |

For each task:

- [ ] **Write every section** in the seven-part format. No two lessons in a topic share
  an arrangement.
- [ ] **Gate the file:**
  - every section has all seven parts;
  - none of `(330, 420)`, `(900, 520)`, `(1565, 470)` or "six stations" appears;
  - each anti-generic check names a real stock picture;
  - comparing the compositions side by side, no two match.
- [ ] **Commit:** `docs: <topic> lessons designed in the <world>`.

### U2: STOP, the user reviews all 46 designs

- [ ] **Add a review index** at the top of `docs/lessons/README.md`, linking every lesson's section.
- [ ] **Ask the user to review** all the designs together, with the two proof lessons as
  the reference. Fold their revisions into the designs.

---

## After U2: building the other 44

Once the designs are approved, the lead writes each lesson's cards (CARD-TEMPLATE.md),
topic by topic, and the agent builds them with the same runner. The lead reviews each
lesson's screenshots before the next lesson's cards run. Along the way:

- **The ruler:** when the last of the nine old lessons is redesigned, delete
  `src/viz/plate/pull.js`, the lazy `host.pull` and the ruler tests in K5.
- **The particle field:** with the last lesson still on the field, delete
  `src/features/field/`, `FieldProvider` (`src/app/(site)/layout.tsx`), `LessonHud`,
  `HudSceneLayout`, `viz/kit/controls`, `hooks` and `tokens`, every lesson's `form.ts`,
  the `.hud-*` rules and the `[data-night]` scope in `site.css`.
- **Old sketches:** delete `sketches/plates/` once nothing imports from it.
- **Before merging into `main`:** subset the canvas fonts in `src/viz/plate/fonts/`
  (the site faces already come subset from `next/font`), then pass `npm run budget` and
  `npm run test:e2e`.
- **Next version:** phones and tablets, with portrait layouts per lesson, touch checked on
  devices, and `e2e/smoke.spec.ts` "fits a phone".
- **Open questions for the user:**
  - Two tracked PDFs in `_temp/` sit in a public repository. Should they be moved,
    deleted, or left?
  - Should the history be rewritten to drop about 100 MB of old screenshots?
